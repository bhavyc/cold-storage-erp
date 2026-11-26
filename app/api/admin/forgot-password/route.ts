import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const attemptTracker = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(req: Request) {
  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const body = await req.json();
    const { username, pin, newPassword } = body;

    if (!username || !pin || !newPassword) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return NextResponse.json({ error: "New password must be at least 6 characters" }, { status: 400 });
    }

    const rateKey = `${clientIp}:${username}`;
    const now = Date.now();
    const record = attemptTracker.get(rateKey);
    if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please try again after 15 minutes." },
        { status: 429 }
      );
    }

    // 1. Fetch Recovery PIN from settings (never use an insecure hardcoded default PIN)
    const pinSetting = await prisma.systemSettings.findUnique({
      where: { key: "ADMIN_RECOVERY_PIN" },
    });

    if (!pinSetting?.value) {
      return NextResponse.json(
        { error: "Admin Recovery PIN is not configured in System Settings." },
        { status: 403 }
      );
    }

    if (pin !== pinSetting.value) {
      const current = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS };
      attemptTracker.set(rateKey, { count: current.count + 1, resetAt: current.resetAt });
      return NextResponse.json({ error: "Invalid Recovery PIN" }, { status: 400 });
    }

    attemptTracker.delete(rateKey);

    // 2. Fetch the target user by username
    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // 3. Restrict reset to ADMIN role only
    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only Admin passwords can be reset via the Recovery PIN. Staff accounts must be reset by the Admin from the registry." },
        { status: 403 }
      );
    }

    // 4. Update the password
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    return NextResponse.json({ success: true, message: "Password updated successfully" });
  } catch (error: any) {
    console.error("FORGOT_PASSWORD_ERR:", error);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
