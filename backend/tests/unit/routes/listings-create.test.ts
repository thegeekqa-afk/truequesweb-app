import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, jsonRequest } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
vi.mock("@/lib/notifications", () => ({ matchWishlistsForNewListing: vi.fn().mockResolvedValue(undefined) }));

const { POST } = await import("@/app/api/listings/route");

const PHOTO = "/uploads/listings/0b7c6a1e-1111-4222-8333-444455556666.jpg";
const valid = {
  title: "Nintendo Switch",
  description: "Con dos mandos",
  wantedExchange: "Una bicicleta",
  categoryId: "cat-1",
  condition: "LIKE_NEW",
  country: "Colombia",
  cityName: "  Medellin ",
  listingType: "ITEM",
  imageUrls: [PHOTO],
};

const create = (body: Record<string, unknown>, opts?: { auth?: boolean }) =>
  POST(jsonRequest("/api/listings", body, opts));

describe("POST /api/listings (validaciones)", () => {
  beforeEach(() => {
    prismaMock.category.findUnique.mockResolvedValue({ id: "cat-1" });
    prismaMock.city.findFirst.mockResolvedValue({ id: "city-medellin" });
    prismaMock.listing.create.mockImplementation(({ data }: { data: object }) =>
      Promise.resolve({ id: "new-listing", ...data })
    );
  });

  it("exige autenticación", async () => {
    expect((await create(valid, { auth: false })).status).toBe(401);
  });

  it.each([
    ["title", { title: "  " }],
    ["wantedExchange", { wantedExchange: undefined }],
    ["categoryId", { categoryId: undefined }],
    ["condition (objeto)", { condition: undefined }],
    ["condition inválida", { condition: "BROKEN" }],
    ["country fuera de la lista", { country: "Brasil" }],
    ["cityName", { cityName: "a" }],
    ["sin foto", { imageUrls: [] }],
    ["dos fotos", { imageUrls: [PHOTO, PHOTO] }],
    ["foto externa", { imageUrls: ["https://evil.example/x.jpg"] }],
    ["servicio sin duración", { listingType: "SERVICE", condition: undefined }],
    ["puntos sin valor", { allowPoints: true }],
  ])("rechaza con 400: %s", async (_name, override) => {
    const res = await create({ ...valid, ...override });
    expect(res.status).toBe(400);
    expect(prismaMock.listing.create).not.toHaveBeenCalled();
  });

  it("la descripción es opcional: sin ella guarda texto vacío", async () => {
    const { description: _omit, ...withoutDescription } = valid;
    void _omit;
    const res = await create(withoutDescription);
    expect(res.status).toBe(201);
    expect(prismaMock.listing.create.mock.calls[0][0].data.description).toBe("");
  });

  it("devuelve 404 si la categoría no existe", async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);
    expect((await create(valid)).status).toBe(404);
  });

  it("crea la publicación con la ciudad normalizada y enlazada", async () => {
    const res = await create(valid);
    expect(res.status).toBe(201);
    const { data } = prismaMock.listing.create.mock.calls[0][0];
    expect(data).toMatchObject({
      ownerId: USER.userId,
      country: "Colombia",
      cityName: "Medellin",
      cityId: "city-medellin",
      condition: "LIKE_NEW",
      listingType: "ITEM",
      images: { create: [{ url: PHOTO, sortOrder: 0 }] },
    });
  });

  it("guarda la ciudad sin enlace cuando no es conocida", async () => {
    prismaMock.city.findFirst.mockResolvedValue(null);
    await create({ ...valid, cityName: "Envigado" });
    expect(prismaMock.listing.create.mock.calls[0][0].data).toMatchObject({ cityName: "Envigado", cityId: null });
  });

  it("un servicio no requiere estado y guarda la duración", async () => {
    const res = await create({ ...valid, listingType: "SERVICE", condition: undefined, durationMinutes: 60 });
    expect(res.status).toBe(201);
    expect(prismaMock.listing.create.mock.calls[0][0].data).toMatchObject({
      listingType: "SERVICE",
      durationMinutes: 60,
      condition: "GOOD",
    });
  });
});
