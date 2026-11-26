import { NextResponse } from "next/server";
import { verifyRole } from "@/lib/auth-guard";

export async function GET() {
  const guard = await verifyRole(["ADMIN"]);
  if (guard.response) return guard.response as Response;

  return NextResponse.json(
    { error: "Use POST /api/admin/seed-demo-data from Admin Dashboard." },
    { status: 403 }
  );
}
