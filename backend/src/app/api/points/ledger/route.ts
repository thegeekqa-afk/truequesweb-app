import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    const entries = await prisma.pointsLedgerEntry.findMany({
      where: { userId: payload.userId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(entries);
  } catch (err) {
    return handleRouteError(err);
  }
}
