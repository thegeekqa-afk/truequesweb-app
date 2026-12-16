import type { Listing } from "@/types";

/** Publicación de ejemplo para pruebas de componentes; se sobrescribe lo necesario. */
export function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "l1",
    title: "Nintendo Switch",
    description: "Con dos mandos y funda",
    wantedExchange: "Una bicicleta",
    condition: "LIKE_NEW",
    listingType: "ITEM",
    durationMinutes: null,
    pointsValue: null,
    allowDirectTrade: true,
    allowPoints: false,
    allowHybrid: false,
    country: "Colombia",
    cityName: "Medellín",
    city: null,
    status: "ACTIVE",
    images: [{ id: "img1", url: "/uploads/listings/switch.jpg", sortOrder: 0 }],
    category: { id: "c1", name: "Videojuegos y consolas", slug: "videojuegos-consolas" },
    owner: { id: "u1", name: "Lucía" },
    createdAt: "2026-12-15T10:00:00.000Z",
    ...overrides,
  } as Listing;
}
