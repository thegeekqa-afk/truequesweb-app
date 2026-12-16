import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Listing } from "@prisma/client";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { matchWishlistsForNewListing } = await import("@/lib/notifications");

const listing = {
  id: "l1",
  ownerId: "owner",
  title: "Tablet Android Samsung",
  description: "Pantalla de 10 pulgadas",
  categoryId: "cat-electronica",
  cityId: "city-madrid",
} as unknown as Listing & { categoryId: string; cityId: string | null };

const wish = (over: Record<string, unknown>) => ({
  userId: "fan",
  title: "Tablet",
  categoryId: null,
  cityId: null,
  ...over,
});

describe("matchWishlistsForNewListing", () => {
  beforeEach(() => prismaMock.notification.create.mockResolvedValue({}));

  it("excluye los deseos del propio dueño en la consulta", async () => {
    prismaMock.wishlistItem.findMany.mockResolvedValue([]);
    await matchWishlistsForNewListing(listing);
    expect(prismaMock.wishlistItem.findMany).toHaveBeenCalledWith({ where: { userId: { not: "owner" } } });
  });

  it("notifica cuando comparten una palabra significativa", async () => {
    prismaMock.wishlistItem.findMany.mockResolvedValue([wish({})]);
    await matchWishlistsForNewListing(listing);
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "fan", type: "WISHLIST_MATCH", link: "/catalogo/l1" }),
    });
  });

  it("ignora palabras vacías y cortas", async () => {
    prismaMock.wishlistItem.findMany.mockResolvedValue([wish({ title: "de la un" })]);
    await matchWishlistsForNewListing(listing);
    expect(prismaMock.notification.create).not.toHaveBeenCalled();
  });

  it("respeta la categoría y la ciudad del deseo cuando están definidas", async () => {
    prismaMock.wishlistItem.findMany.mockResolvedValue([
      wish({ categoryId: "cat-ropa" }),
      wish({ cityId: "city-bogota" }),
    ]);
    await matchWishlistsForNewListing(listing);
    expect(prismaMock.notification.create).not.toHaveBeenCalled();
  });

  it("una publicación sin ciudad conocida no coincide con deseos atados a una ciudad", async () => {
    prismaMock.wishlistItem.findMany.mockResolvedValue([wish({ cityId: "city-madrid" })]);
    await matchWishlistsForNewListing({ ...listing, cityId: null });
    expect(prismaMock.notification.create).not.toHaveBeenCalled();
  });
});
