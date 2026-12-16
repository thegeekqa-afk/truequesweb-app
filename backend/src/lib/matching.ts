import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export function orderPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

const matchListingSelect = {
  select: {
    id: true,
    title: true,
    images: { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } },
  },
};

export const matchInclude = {
  listingA: matchListingSelect,
  listingB: matchListingSelect,
};

type MatchWithListings = {
  id: string;
  userAId: string;
  userBId: string;
  createdAt: Date;
  tradedAt?: Date | null;
  tradePoints?: number | null;
  listingA: { id: string; title: string; images: { url: string }[] } | null;
  listingB: { id: string; title: string; images: { url: string }[] } | null;
};

function toListingSummary(l: MatchWithListings["listingA"]) {
  return l ? { id: l.id, title: l.title, imageUrl: l.images[0]?.url ?? null } : null;
}

/**
 * Vista del match desde el punto de vista de `viewerId`: "myListing" es el
 * artículo propio que le gustó al otro, "theirListing" el del otro que le
 * gustó a quien mira.
 */
export function matchView(match: MatchWithListings, viewerId: string) {
  const viewerIsA = match.userAId === viewerId;
  return {
    id: match.id,
    createdAt: match.createdAt,
    /** Fecha del trueque aceptado (null si el match vino solo de "me gusta"). */
    tradedAt: match.tradedAt ?? null,
    /** Puntos pagados en el trueque, si fue un canje con puntos. */
    tradePoints: match.tradePoints ?? null,
    otherUserId: viewerIsA ? match.userBId : match.userAId,
    myListing: toListingSummary(viewerIsA ? match.listingA : match.listingB),
    theirListing: toListingSummary(viewerIsA ? match.listingB : match.listingA),
  };
}

/**
 * Hay match cuando el usuario A le dio like a alguna publicación del usuario B,
 * Y el usuario B le dio like a alguna publicación del usuario A (interés mutuo
 * en el inventario del otro, no necesariamente en la misma publicación).
 * Se guardan los dos artículos que lo originaron.
 */
export async function checkAndCreateMatch(
  likerId: string,
  likedListing: { id: string; ownerId: string; title: string }
) {
  const listingOwnerId = likedListing.ownerId;
  if (likerId === listingOwnerId) return null;

  const reciprocal = await prisma.like.findFirst({
    where: { likerId: listingOwnerId, listing: { ownerId: likerId } },
    orderBy: { createdAt: "desc" },
    include: { listing: { select: { id: true, title: true } } },
  });
  if (!reciprocal) return null;

  const [userAId, userBId] = orderPair(likerId, listingOwnerId);
  const existing = await prisma.match.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
    include: matchInclude,
  });
  if (existing) return { match: existing, isNew: false };

  // listingA = artículo de A (que le gustó a B); listingB = artículo de B.
  const listingIdOf: Record<string, string> = {
    [listingOwnerId]: likedListing.id,
    [likerId]: reciprocal.listing.id,
  };

  const match = await prisma.match.create({
    data: { userAId, userBId, listingAId: listingIdOf[userAId], listingBId: listingIdOf[userBId] },
    include: matchInclude,
  });

  const [userA, userB] = await Promise.all([
    prisma.user.findUnique({ where: { id: userAId } }),
    prisma.user.findUnique({ where: { id: userBId } }),
  ]);
  const titleA = match.listingA?.title;
  const titleB = match.listingB?.title;
  const items = titleA && titleB ? ` por "${titleA}" ↔ "${titleB}"` : "";

  await createNotification(
    userAId,
    "MATCH_FOUND",
    `¡Tienes un match con ${userB?.name ?? "otro usuario"}${items}! Ya pueden chatear.`,
    `/matches/${match.id}`
  );
  await createNotification(
    userBId,
    "MATCH_FOUND",
    `¡Tienes un match con ${userA?.name ?? "otro usuario"}${items}! Ya pueden chatear.`,
    `/matches/${match.id}`
  );

  return { match, isNew: true };
}
