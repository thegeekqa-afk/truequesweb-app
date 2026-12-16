import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { createNotification } from "@/lib/notifications";
import { creditPoints, debitPoints, InsufficientPointsError } from "@/lib/points";
import { TRADE_BONUS_POINTS, openTradeMatch } from "@/lib/trades";

type Params = { params: Promise<{ id: string }> };

/**
 * Acepta una propuesta: marca los artículos como intercambiados, mueve los
 * puntos si fue un canje, abona el bono a ambos y abre el chat en Matches.
 */
export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const offer = await prisma.offer.findUnique({
      where: { id },
      include: { listing: true, counterListing: true },
    });
    if (!offer) return jsonError("Oferta no encontrada", 404);
    if (offer.listing.ownerId !== payload.userId) {
      return jsonError("Solo el dueño de la publicación puede aceptar esta oferta", 403);
    }
    if (offer.status !== "PENDING") {
      return jsonError("Esta oferta ya fue respondida", 409);
    }
    if (offer.listing.status !== "ACTIVE") {
      return jsonError("Tu publicación ya no está disponible", 409);
    }
    if (offer.counterListing && offer.counterListing.status !== "ACTIVE") {
      return jsonError("La publicación que te ofrecían ya no está disponible", 409);
    }

    const now = new Date();
    const { accepted, match } = await prisma.$transaction(async (tx) => {
      if (offer.kind === "POINTS") {
        // El canje: los puntos salen del perfil de quien compra y pasan al del dueño.
        const amount = offer.pointsAmount ?? 0;
        await debitPoints(tx, offer.senderId, amount, `Canje: ${offer.listing.title}`, offer.id);
        await creditPoints(tx, offer.listing.ownerId, amount, `Entrega: ${offer.listing.title}`, offer.id);
      }

      if (offer.counterListingId) {
        await tx.listing.update({ where: { id: offer.counterListingId }, data: { status: "TRADED" } });
      }
      await tx.listing.update({ where: { id: offer.listingId }, data: { status: "TRADED" } });

      const accepted = await tx.offer.update({
        where: { id: offer.id },
        data: { status: "ACCEPTED", respondedAt: now },
      });

      // Las demás propuestas por cualquiera de los dos artículos ya no se pueden cumplir.
      const tradedIds = [offer.listingId, offer.counterListingId].filter((x): x is string => !!x);
      await tx.offer.updateMany({
        where: {
          status: "PENDING",
          id: { not: offer.id },
          OR: [{ listingId: { in: tradedIds } }, { counterListingId: { in: tradedIds } }],
        },
        data: { status: "REJECTED", respondedAt: now },
      });

      const match = await openTradeMatch(tx, offer, now);
      return { accepted, match };
    });

    await createNotification(
      offer.senderId,
      "OFFER_ACCEPTED",
      `¡Aceptaron tu propuesta por "${offer.listing.title}"! Ganaste ${TRADE_BONUS_POINTS} puntos. Coordinen el intercambio en el chat.`,
      `/matches/${match.id}`
    ).catch((err) => console.error("notificación de oferta aceptada", err));

    return NextResponse.json({ ...accepted, matchId: match.id, bonusPoints: TRADE_BONUS_POINTS });
  } catch (err) {
    if (err instanceof InsufficientPointsError) {
      return jsonError("El remitente ya no tiene puntos suficientes", 409);
    }
    return handleRouteError(err);
  }
}
