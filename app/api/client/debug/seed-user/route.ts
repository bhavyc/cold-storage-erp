import { NextResponse } from "next/server";

export async function GET(request: Request) {
  // Delegate directly to the comprehensive admin seed-demo-data handler
  const { origin } = new URL(request.url);
  const res = await fetch(`${origin}/api/admin/seed-demo-data`);
  const data = await res.json();
  return NextResponse.json(data);
}
