import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, jsonRequest, routeParams } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { PUT, DELETE } = await import("@/app/api/listings/[id]/route");

const existing = {
  id: "l1",
  ownerId: USER.userId,
  status: "ACTIVE",
  listingType: "ITEM",
  country: "Colombia",
  cityName: "Medellín",
  allowPoints: false,
  pointsValue: null,
};

const put = (body: unknown) => PUT(jsonRequest("/api/listings/l1", body, { method: "PUT" }), routeParams({ id: "l1" }));
const del = () => DELETE(jsonRequest("/api/listings/l1", undefined, { method: "DELETE" }), routeParams({ id: "l1" }));

describe("PUT /api/listings/:id (editar desde el perfil)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.listing.findUnique.mockResolvedValue(existing);
    prismaMock.listing.update.mockImplementation(async ({ data }) => ({ ...existing, ...data }));
    prismaMock.category.findUnique.mockResolvedValue({ id: "c2" });
    prismaMock.city.findFirst.mockResolvedValue(null);
  });

  it("guarda los campos editados (recortando espacios)", async () => {
    const res = await put({ title: "  Bicicleta  ", description: "Rodado 29", wantedExchange: "Casco", categoryId: "c2" });
    expect(res.status).toBe(200);
    expect(prismaMock.listing.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "l1" },
        data: expect.objectContaining({ title: "Bicicleta", description: "Rodado 29", categoryId: "c2" }),
      })
    );
  });

  it("reemplaza la foto cuando llega una nueva", async () => {
    const url = "/uploads/listings/abc-123.webp";
    expect((await put({ imageUrls: [url] })).status).toBe(200);
    expect(prismaMock.listingImage.deleteMany).toHaveBeenCalledWith({ where: { listingId: "l1" } });
    expect(prismaMock.listingImage.createMany).toHaveBeenCalledWith({
      data: [{ url, sortOrder: 0, listingId: "l1" }],
    });
  });

  it("permite dejar la descripción vacía", async () => {
    const res = await put({ description: "   " });
    expect(res.status).toBe(200);
    expect(prismaMock.listing.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ description: "" }) })
    );
  });

  it("no toca la foto si no se envía", async () => {
    await put({ title: "Otro título" });
    expect(prismaMock.listingImage.deleteMany).not.toHaveBeenCalled();
  });

  it.each([
    [{ title: "   " }, "título"],
    [{ wantedExchange: " " }, "a cambio"],
    [{ condition: "ROTO" }, "Estado"],
    [{ status: "TRADED" }, "activar o pausar"],
    [{ imageUrls: ["https://otro-sitio.com/x.jpg"] }, "una foto"],
    [{ imageUrls: [] }, "una foto"],
    [{ allowPoints: true }, "pointsValue"],
    [{ country: "Brasil" }, "país"],
    [{ cityName: "x" }, "ciudad"],
    [{ durationMinutes: 30 }, "servicios"],
  ])("rechaza %j", async (body, message) => {
    const res = await put(body);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(message);
    expect(prismaMock.listing.update).not.toHaveBeenCalled();
  });

  it("404 si la categoría no existe", async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);
    expect((await put({ categoryId: "nope" })).status).toBe(404);
  });

  it("403 si la publicación es de otra persona", async () => {
    prismaMock.listing.findUnique.mockResolvedValue({ ...existing, ownerId: "otro" });
    expect((await put({ title: "x" })).status).toBe(403);
  });

  it("409 si ya se intercambió", async () => {
    prismaMock.listing.findUnique.mockResolvedValue({ ...existing, status: "TRADED" });
    expect((await put({ title: "x" })).status).toBe(409);
  });

  it("401 sin sesión", async () => {
    const res = await PUT(jsonRequest("/api/listings/l1", {}, { method: "PUT", auth: false }), routeParams({ id: "l1" }));
    expect(res.status).toBe(401);
  });
});

describe("DELETE /api/listings/:id (borrar desde el perfil)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.listing.findUnique.mockResolvedValue(existing);
  });

  it("borra y rechaza las propuestas pendientes que la ofrecían", async () => {
    expect((await del()).status).toBe(200);
    expect(prismaMock.offer.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { counterListingId: "l1", status: "PENDING" },
        data: expect.objectContaining({ status: "REJECTED" }),
      })
    );
    expect(prismaMock.listing.delete).toHaveBeenCalledWith({ where: { id: "l1" } });
  });

  it("403 si no es tuya", async () => {
    prismaMock.listing.findUnique.mockResolvedValue({ ...existing, ownerId: "otro" });
    expect((await del()).status).toBe(403);
    expect(prismaMock.listing.delete).not.toHaveBeenCalled();
  });
});
