import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { checkAndCreateMatch, matchView } from "@/lib/matching";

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

    const result = await checkAndCreateMatch(payload.userId, listing);
    const match = result ? matchView(result.match, payload.userId) : null;

    return NextResponse.json({
      liked: true,
      matched: !!match,
      // Solo un match recién creado dispara la animación en el frontend.
      newMatch: result?.isNew ?? false,
      matchId: match?.id ?? null,
      match,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
