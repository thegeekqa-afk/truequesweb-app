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
    delete: vi.fn(),
    count: vi.fn(),
  });
  return {
    category: model(),
    city: model(),
    like: model(),
    match: model(),
    user: model(),
    listing: model(),
    notification: model(),
    wishlistItem: model(),
    pointsLedgerEntry: model(),
  };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>;
