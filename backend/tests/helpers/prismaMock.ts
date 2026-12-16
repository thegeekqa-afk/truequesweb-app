import { vi } from "vitest";

/**
 * Doble de PrismaClient con solo los delegados que usan los módulos bajo
 * prueba. Cada método es un vi.fn() que cada prueba configura.
 */
export function createPrismaMock() {
  const model = () => ({
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    updateMany: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    createMany: vi.fn(),
    count: vi.fn(),
  });
  const mock = {
    category: model(),
    city: model(),
    like: model(),
    match: model(),
    user: model(),
    listing: model(),
    notification: model(),
    wishlistItem: model(),
    pointsLedgerEntry: model(),
    offer: model(),
    listingImage: model(),
    passwordResetToken: model(),
    chatMessage: model(),
    /**
     * Igual que Prisma: con un arreglo espera todas las operaciones; con una
     * función la llama pasándole este mismo doble como cliente de la transacción.
     */
    $transaction: vi.fn(async (arg: unknown) =>
      typeof arg === "function" ? (arg as (tx: unknown) => unknown)(mock) : Promise.all(arg as unknown[])
    ),
  };
  return mock;
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
