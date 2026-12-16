import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@prisma/client";
import { InsufficientPointsError, creditPoints, debitPoints } from "@/lib/points";

function fakeTx(balance: number) {
  return {
    user: {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ id: "u1", pointsBalance: balance }),
      update: vi.fn().mockResolvedValue({}),
    },
    pointsLedgerEntry: { create: vi.fn().mockResolvedValue({}) },
  };
}
const asTx = (tx: ReturnType<typeof fakeTx>) => tx as unknown as Prisma.TransactionClient;

describe("puntos", () => {
  it("acredita puntos y registra el movimiento", async () => {
    const tx = fakeTx(0);
    await creditPoints(asTx(tx), "u1", 20, "Venta", "offer-1");
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { pointsBalance: { increment: 20 } },
    });
    expect(tx.pointsLedgerEntry.create).toHaveBeenCalledWith({
      data: { userId: "u1", amount: 20, reason: "Venta", offerId: "offer-1" },
    });
  });

  it("debita puntos con saldo suficiente y registra un movimiento negativo", async () => {
    const tx = fakeTx(50);
    await debitPoints(asTx(tx), "u1", 50, "Compra");
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "u1" },
      data: { pointsBalance: { decrement: 50 } },
    });
    expect(tx.pointsLedgerEntry.create).toHaveBeenCalledWith({
      data: { userId: "u1", amount: -50, reason: "Compra", offerId: undefined },
    });
  });

  it("rechaza el débito sin saldo suficiente y no toca nada", async () => {
    const tx = fakeTx(10);
    await expect(debitPoints(asTx(tx), "u1", 11, "Compra")).rejects.toBeInstanceOf(InsufficientPointsError);
    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.pointsLedgerEntry.create).not.toHaveBeenCalled();
  });
});
