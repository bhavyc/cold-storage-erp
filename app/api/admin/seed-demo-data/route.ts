import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyRole } from "@/lib/auth-guard";

export async function POST() {
  return handleSeed();
}

export async function GET() {
  return handleSeed();
}

async function handleSeed() {
  try {
    const guard = await verifyRole(["ADMIN"]);
    if (guard.response) return guard.response as Response;

    const demoMobile = "1234567890";

    // 1. Ensure Category exists
    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          code: "CAT-VEG",
          name: "VEGETABLES & PRODUCE",
        },
      });
    }

    // 2. Ensure Unit exists
    let unit = await prisma.unit.findFirst();
    if (!unit) {
      unit = await prisma.unit.create({
        data: {
          code: "BAGS",
          name: "BAGS (50 KG)",
          type: "Packaging",
          emptyWeight: 0.15,
        },
      });
    }

    // 3. Ensure Item exists
    let item = await prisma.item.findFirst();
    if (!item) {
      item = await prisma.item.create({
        data: {
          code: "ITEM-POTATO-01",
          name: "POTATO (KUFRI JYOTI)",
          categoryId: category.id,
          gstRate: 0,
        },
      });
    }

    // 4. Ensure Chamber exists
    let chamber = await prisma.chamber.findFirst();
    if (!chamber) {
      chamber = await prisma.chamber.create({
        data: {
          code: "CH-01",
          name: "CHAMBER 01",
          type: "Cold Room",
          capacityMode: "Bags",
          totalCapacity: 50000,
        },
      });
    }

    // 5. Create or Update Demo Party
    let party = await prisma.party.findFirst({
      where: {
        mobiles: { has: demoMobile },
      },
    });

    if (!party) {
      party = await prisma.party.create({
        data: {
          partyCode: "DEMO-APL-01",
          tradeName: "Apple Demo Merchant",
          proprietor: "Review Demo User",
          mobiles: [demoMobile],
          email: "reviewer@apple.com",
          address: "Plot 14, Agriculture Market Yard",
          pincode: "110001",
          paymentPreference: "Credit",
          openingBalance: 15000,
          openingMode: "Debit",
          maxAllowedCredit: 50000,
        },
      });
    } else {
      party = await prisma.party.update({
        where: { id: party.id },
        data: {
          tradeName: "Apple Demo Merchant",
          email: "reviewer@apple.com",
          paymentPreference: "Credit",
          openingBalance: 15000,
          openingMode: "Debit",
          maxAllowedCredit: 50000,
        },
      });
    }

    // 6. Create or Upsert Demo Customer User
    await prisma.user.upsert({
      where: { username: demoMobile },
      update: {
        partyId: party.id,
        role: "CUSTOMER",
        status: true,
      },
      create: {
        username: demoMobile,
        name: "Apple Demo Merchant",
        password: "otp_authenticated",
        role: "CUSTOMER",
        partyId: party.id,
        status: true,
      },
    });

    // 7. Create Demo Stock Lots
    const lot1No = "LOT-DEMO-101";
    let lot1 = await prisma.lot.findUnique({ where: { lotNo: lot1No } });
    if (!lot1) {
      lot1 = await prisma.lot.create({
        data: {
          lotNo: lot1No,
          mrNo: "MR-101",
          partyId: party.id,
          itemId: item.id,
          unitId: unit.id,
          chamberId: chamber.id,
          floor: "Floor 1",
          pole: "Pole A",
          marka: "KUFRI-JYOTI-A",
          receivedQty: 250,
          balanceQty: 200,
          arrivalDate: new Date(Date.now() - 15 * 86400000),
          perUnitWgt: 50,
          totalNetWgt: 12500,
          totalTareWgt: 250,
          lotValue: 250000,
        },
      });
    }

    const lot2No = "LOT-DEMO-102";
    let lot2 = await prisma.lot.findUnique({ where: { lotNo: lot2No } });
    if (!lot2) {
      lot2 = await prisma.lot.create({
        data: {
          lotNo: lot2No,
          mrNo: "MR-102",
          partyId: party.id,
          itemId: item.id,
          unitId: unit.id,
          chamberId: chamber.id,
          floor: "Floor 2",
          pole: "Pole B",
          marka: "CHANDRAMUKHI-SUPER",
          receivedQty: 180,
          balanceQty: 180,
          arrivalDate: new Date(Date.now() - 5 * 86400000),
          perUnitWgt: 50,
          totalNetWgt: 9000,
          totalTareWgt: 180,
          lotValue: 180000,
        },
      });
    }

    // 8. Create Demo Outward Entry for Lot 1
    const gpNo = "GP-DEMO-01";
    const existingGp = await prisma.outwardEntry.findUnique({ where: { gpNo } });
    if (!existingGp && lot1) {
      await prisma.outwardEntry.create({
        data: {
          gpNo: gpNo,
          lotId: lot1.id,
          qty: 50,
          netWeight: 2500,
          personName: "Ramesh Kumar (Transporter)",
          vehicleNo: "DL-01-AB-1234",
          gpDate: new Date(Date.now() - 2 * 86400000),
        },
      });
    }

    // 9. Create Sample Demand
    const demandNo = "DMD-DEMO-01";
    const existingDemand = await prisma.demand.findUnique({ where: { demandNo } });
    if (!existingDemand && lot1) {
      await prisma.demand.create({
        data: {
          demandNo: demandNo,
          partyId: party.id,
          status: "Pending",
          date: new Date(),
          items: {
            create: [
              {
                lotId: lot1.id,
                qty: 20,
              },
            ],
          },
        },
      });
    }

    // 10. Create Sample Receipt Voucher for realistic Ledger
    const vocNo = "REC-DEMO-01";
    const existingVoucher = await prisma.voucher.findUnique({ where: { voucherNo: vocNo } });
    if (!existingVoucher) {
      await prisma.voucher.create({
        data: {
          voucherNo: vocNo,
          partyId: party.id,
          group: "Receipt",
          vocType: "Receipt",
          totalAmount: 5000,
          remarks: "Advance Storage Payment Received (UPI)",
          date: new Date(Date.now() - 7 * 86400000),
        },
      });
    }

    // 11. Create a Welcome Notification
    await prisma.clientNotification.create({
      data: {
        partyId: party.id,
        title: "Cold Storage Inventory Active",
        message: "Your storage lots (LOT-DEMO-101 and LOT-DEMO-102) are safely stored in Chamber 01.",
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "App Store Demo Data created successfully!",
      credentials: {
        mobile: demoMobile,
        otp: "123456",
        party: party.tradeName,
        lots: [lot1No, lot2No],
        totalBags: 380,
        outstandingBalance: 10000,
      },
    });
  } catch (error: any) {
    console.error("Seed Demo Data Error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed demo data" }, { status: 500 });
  }
}

