import { Prisma } from "@prisma/client";

/** Código de Prisma para "write conflict or deadlock" (MySQL lo resuelve abortando una de las dos). */
const RETRYABLE_CODES = new Set(["P2034"]);

export function isRetryableTxError(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && RETRYABLE_CODES.has(err.code);
}

/**
 * Ejecuta una transacción y la reintenta si MySQL la abortó por un deadlock
 * o conflicto de escritura con otra transacción concurrente. Es seguro porque
 * una transacción abortada no deja cambios a medias.
 */
export async function withTxRetry<T>(run: () => Promise<T>, attempts = 3, baseDelayMs = 50): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (err) {
      if (attempt >= attempts || !isRetryableTxError(err)) throw err;
      await new Promise((r) => setTimeout(r, baseDelayMs * attempt + Math.random() * baseDelayMs));
    }
  }
}
