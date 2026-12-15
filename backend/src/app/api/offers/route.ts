import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const [sent, received] = await Promise.all([
      prisma.offer.findMany({
        where: { senderId: payload.userId },
        include: {
          listing: { select: { id: true, title: true, ownerId: true } },
          counterListing: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.offer.findMany({
        where: { listing: { ownerId: payload.userId } },
        include: {
          listing: { select: { id: true, title: true } },
          sender: { select: { id: true, name: true } },
          counterListing: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ sent, received });
  } catch (err) {
    return handleRouteError(err);
  }
}
