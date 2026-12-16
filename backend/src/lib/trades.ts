import type { Prisma } from "@prisma/client";
import { orderPair } from "@/lib/matching";
import { creditPoints } from "@/lib/points";

/** Puntos que recibe cada persona cuando se acepta un trueque. */
export const TRADE_BONUS_POINTS = 10;

type AcceptedOffer = {
  id: string;
  kind: string;
  senderId: string;
  pointsAmount: number | null;
  counterListingId: string | null;
  counterListing?: { title: string } | null;
  listing: { id: string; title: string; ownerId: string };
};

/**
 * Lleva un trueque aceptado a Matches para que ambas personas coordinen por
 * el chat: crea el match del par (o reutiliza el que ya tenían por "me gusta"),
 * guarda los artículos y la fecha del trueque, abona el bono a cada uno y deja
 * un primer mensaje en el chat. Corre dentro de la transacción de aceptar.
 */
export async function openTradeMatch(tx: Prisma.TransactionClient, offer: AcceptedOffer, now = new Date()) {
  const ownerId = offer.listing.ownerId;
  const [userAId, userBId] = orderPair(ownerId, offer.senderId);
  const listingOf: Record<string, string | null> = {
    [ownerId]: offer.listing.id,
    [offer.senderId]: offer.counterListingId,
  };
  const tradePoints = offer.kind === "POINTS" ? offer.pointsAmount : null;
  const tradeData = {
    listingAId: listingOf[userAId],
    listingBId: listingOf[userBId],
    tradedAt: now,
    offerId: offer.id,
    tradePoints,
  };

  const match = await tx.match.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    create: { userAId, userBId, ...tradeData },
    update: tradeData,
  });

  const reason = `Bono por trueque: ${offer.listing.title}`;
  await creditPoints(tx, ownerId, TRADE_BONUS_POINTS, reason, offer.id);
  await creditPoints(tx, offer.senderId, TRADE_BONUS_POINTS, reason, offer.id);

  const given = tradePoints ? `${tradePoints} puntos` : offer.counterListing?.title;
  const items = given ? `"${offer.listing.title}" ↔ ${tradePoints ? given : `"${given}"`}` : `"${offer.listing.title}"`;
  await tx.chatMessage.create({
    data: {
      matchId: match.id,
      senderId: ownerId,
      content: `✅ Acepté tu propuesta: ${items}. Escribamos aquí para acordar cómo y dónde hacemos el intercambio.`,
    },
  });

  return match;
}
