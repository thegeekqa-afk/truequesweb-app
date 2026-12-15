import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";
import { co2EstimateForCategory } from "@/lib/impact";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const tradedListings = await prisma.listing.findMany({
      where: { ownerId: payload.userId, status: "TRADED" },
      include: { category: true },
    });

    const breakdownMap = new Map<string, { category: string; co2Kg: number; count: number }>();
    let totalCo2Kg = 0;

    for (const listing of tradedListings) {
      const co2 = co2EstimateForCategory(listing.category.slug);
      totalCo2Kg += co2;
      const entry = breakdownMap.get(listing.category.slug) ?? {
        category: listing.category.name,
        co2Kg: 0,
        count: 0,
      };
      entry.co2Kg += co2;
      entry.count += 1;
      breakdownMap.set(listing.category.slug, entry);
    }

    return NextResponse.json({
      totalCo2Kg,
      itemsTraded: tradedListings.length,
      breakdown: Array.from(breakdownMap.values()),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
