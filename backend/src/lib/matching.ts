import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

function orderPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

/**
 * Hay match cuando el usuario A le dio like a alguna publicación del usuario B,
 * Y el usuario B le dio like a alguna publicación del usuario A (interés mutuo
 * en el inventario del otro, no necesariamente en la misma publicación).
 */
export async function checkAndCreateMatch(likerId: string, listingOwnerId: string) {
  if (likerId === listingOwnerId) return null;

  const reciprocal = await prisma.like.findFirst({
    where: { likerId: listingOwnerId, listing: { ownerId: likerId } },
  });
  if (!reciprocal) return null;

  const [userAId, userBId] = orderPair(likerId, listingOwnerId);
  const existing = await prisma.match.findUnique({
    where: { userAId_userBId: { userAId, userBId } },
  });
  if (existing) return existing;

  const match = await prisma.match.create({ data: { userAId, userBId } });

  const [userA, userB] = await Promise.all([
    prisma.user.findUnique({ where: { id: userAId } }),
    prisma.user.findUnique({ where: { id: userBId } }),
  ]);

  await createNotification(
    userAId,
    "MATCH_FOUND",
    `¡Tienes un match con ${userB?.name ?? "otro usuario"}! Ya pueden chatear.`,
    `/matches/${match.id}`
  );
  await createNotification(
    userBId,
    "MATCH_FOUND",
    `¡Tienes un match con ${userA?.name ?? "otro usuario"}! Ya pueden chatear.`,
    `/matches/${match.id}`
  );

  return match;
}
