import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { username }
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    if (!user.status) {
      return NextResponse.json({ error: "Account is disabled. Please contact Admin." }, { status: 403 });
    }

    const allowedRoles = ["ADMIN", "MANAGER", "OPERATOR", "GATEKEEPER"];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json({ error: "Access denied. Unauthorized role." }, { status: 403 });
    }

    // Manager Level check (Manager Level 1 is blocked from GP operations)
    if (user.role === "MANAGER") {
      if (user.name.startsWith("[M1] ")) {
        return NextResponse.json({ error: "Access denied. Junior Manager (L1) cannot perform Gate Pass operations." }, { status: 403 });
      }
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    // Clean name of Manager level prefixes for mobile display
    let displayName = user.name;
    if (user.role === "MANAGER" && (user.name.startsWith("[M2] ") || user.name.startsWith("[M3] "))) {
      displayName = user.name.substring(5);
    }

    return NextResponse.json({
      success: true,
      message: "Login successful",
      data: {
        id: user.id,
        name: displayName,
        username: user.username,
        role: user.role
      }
    });

  } catch (error: any) {
    console.error("STAFF_LOGIN_ERR:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
