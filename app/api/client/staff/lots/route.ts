import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRole } from "@/lib/auth-guard";

export async function GET(req: Request) {
  try {
    const staffUserId = req.headers.get("x-staff-user-id");
    if (!staffUserId) {
      return NextResponse.json({ error: "Unauthorized. Session expired." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: staffUserId }
    });

    if (!user || !user.status) {
      return NextResponse.json({ error: "Unauthorized. Account is disabled or invalid." }, { status: 401 });
    }

    const allowedRoles = ["ADMIN", "MANAGER", "OPERATOR", "GATEKEEPER"];
    if (!allowedRoles.includes(user.role)) {
      return NextResponse.json({ error: "Forbidden. Access Denied." }, { status: 403 });
    }

    if (user.role === "MANAGER" && user.name.startsWith("[M1] ")) {
      return NextResponse.json({ error: "Forbidden. Junior Managers (L1) cannot perform this action." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const partyId = searchParams.get("partyId");

    if (!partyId) {
      return NextResponse.json({ error: "Party ID is required" }, { status: 400 });
    }

    const lots = await prisma.lot.findMany({
      where: {
        partyId,
        balanceQty: { gt: 0 }
      },
      include: {
        item: { select: { name: true } },
        chamber: { select: { code: true } },
        unit: { select: { name: true } }
      },
      orderBy: { lotNo: "asc" }
    });

    const results = lots.map(lot => ({
      id: lot.id,
      lotNo: lot.lotNo,
      mrNo: lot.mrNo,
      itemName: lot.item.name,
      chamberCode: lot.chamber?.code || "N/A",
      unitName: lot.unit.name,
      balanceQty: lot.balanceQty,
      receivedQty: lot.receivedQty,
      marka: lot.marka || "",
      variety: lot.variety || ""
    }));

    return NextResponse.json({ success: true, data: results });

  } catch (error: any) {
    console.error("STAFF_LOTS_ERR:", error);
    return NextResponse.json({ error: "Failed to fetch lots list" }, { status: 500 });
  }
}
