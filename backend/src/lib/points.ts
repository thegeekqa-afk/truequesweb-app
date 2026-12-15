import type { Prisma } from "@prisma/client";

export class InsufficientPointsError extends Error {
  constructor() {
    super("Puntos insuficientes");
  }
}

export async function creditPoints(
  tx: Prisma.TransactionClient,
  userId: string,
  amount: number,
  reason: string,
  offerId?: string
) {
  await tx.user.update({ where: { id: userId }, data: { pointsBalance: { increment: amount } } });
  await tx.pointsLedgerEntry.create({ data: { userId, amount, reason, offerId } });
}

export async function debitPoints(
  tx: Prisma.TransactionClient,
  userId: string,
  amount: number,
  reason: string,
  offerId?: string
) {
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  if (user.pointsBalance < amount) {
    throw new InsufficientPointsError();
  }
  await tx.user.update({ where: { id: userId }, data: { pointsBalance: { decrement: amount } } });
  await tx.pointsLedgerEntry.create({ data: { userId, amount: -amount, reason, offerId } });
}
