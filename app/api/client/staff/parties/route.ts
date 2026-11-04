import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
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
      return NextResponse.json({ error: "Forbidden. Junior Managers (L1) cannot view this information." }, { status: 403 });
    }

    const parties = await prisma.party.findMany({
      orderBy: { tradeName: "asc" }
    });

    const results = [];

    for (const party of parties) {
      // Calculate active outstanding balance (Ledger based)
      const balanceResult = await prisma.voucherItem.aggregate({
        where: { ledger: { code: `ACC-${party.partyCode}` } },
        _sum: { debit: true, credit: true }
      });

      const opBal = new Prisma.Decimal(party.openingBalance || 0);
      const totalDebits = (balanceResult._sum.debit || new Prisma.Decimal(0)).add(party.openingMode === "Debit" ? opBal : 0);
      const totalCredits = (balanceResult._sum.credit || new Prisma.Decimal(0)).add(party.openingMode === "Credit" ? opBal : 0);
      
      const outstanding = totalDebits.minus(totalCredits).toNumber();

      // Count unpaid bills (for Cash party validation check)
      const unpaidBillsCount = await prisma.invoice.count({
        where: { partyId: party.id, status: "Unpaid" }
      });

      results.push({
        id: party.id,
        tradeName: party.tradeName,
        partyCode: party.partyCode,
        paymentPreference: party.paymentPreference,
        maxAllowedCredit: party.maxAllowedCredit ? Number(party.maxAllowedCredit) : null,
        outstanding,
        unpaidBillsCount
      });
    }

    return NextResponse.json({ success: true, data: results });

  } catch (error: any) {
    console.error("STAFF_PARTIES_ERR:", error);
    return NextResponse.json({ error: "Failed to fetch parties list" }, { status: 500 });
  }
}
