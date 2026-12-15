import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { checkAndCreateMatch } from "@/lib/matching";

export async function POST(request: Request) {
  try {
    const payload = requireAuth(request);
    const { listingId } = (await request.json()) as { listingId?: string };
    if (!listingId) return jsonError("Falta el campo listingId");

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) return jsonError("Publicación no encontrada", 404);
    if (listing.ownerId === payload.userId) {
      return jsonError("No puedes darle like a tu propia publicación");
    }

    await prisma.like.upsert({
      where: { likerId_listingId: { likerId: payload.userId, listingId } },
      update: {},
      create: { likerId: payload.userId, listingId },
    });

    const match = await checkAndCreateMatch(payload.userId, listing.ownerId);

    return NextResponse.json({ liked: true, matched: !!match, matchId: match?.id ?? null });
  } catch (err) {
    return handleRouteError(err);
  }
}
