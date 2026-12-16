import { Prisma } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { withTxRetry } from "@/lib/transactions";

const deadlock = () =>
  new Prisma.PrismaClientKnownRequestError("Transaction failed due to a write conflict or a deadlock", {
    code: "P2034",
    clientVersion: "test",
  });

describe("withTxRetry", () => {
  it("reintenta cuando MySQL aborta por deadlock", async () => {
    const run = vi.fn().mockRejectedValueOnce(deadlock()).mockResolvedValueOnce("ok");
    await expect(withTxRetry(run, 3, 1)).resolves.toBe("ok");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("se rinde después del último intento", async () => {
    const run = vi.fn().mockRejectedValue(deadlock());
    await expect(withTxRetry(run, 3, 1)).rejects.toMatchObject({ code: "P2034" });
    expect(run).toHaveBeenCalledTimes(3);
  });

  it("no reintenta otros errores", async () => {
    const run = vi.fn().mockRejectedValue(new Error("puntos insuficientes"));
    await expect(withTxRetry(run, 3, 1)).rejects.toThrow("puntos insuficientes");
    expect(run).toHaveBeenCalledTimes(1);
  });
});
