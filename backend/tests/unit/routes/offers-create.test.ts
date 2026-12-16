import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { jsonRequest, routeParams } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { POST } = await import("@/app/api/listings/[id]/offers/route");

const target = {
  id: "t1",
  title: "Bicicleta",
  ownerId: "otro",
  status: "ACTIVE",
  allowDirectTrade: true,
  allowPoints: true,
  allowHybrid: true, // publicaciones antiguas pueden tenerlo marcado
  pointsValue: 50,
};
const offer = (body: unknown) => POST(jsonRequest("/api/listings/t1/offers", body), routeParams({ id: "t1" }));

describe("POST /api/listings/:id/offers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.listing.findUnique.mockResolvedValue(target);
    prismaMock.offer.create.mockImplementation(async ({ data }) => ({ id: "o1", ...data }));
    prismaMock.user.findUnique.mockResolvedValue({ pointsBalance: 80, name: "Beto" });
  });

  it("rechaza el trueque híbrido aunque la publicación lo tuviera habilitado", async () => {
    const res = await offer({ message: "hola", kind: "HYBRID", moneyAmountCents: 1000 });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/híbrido ya no está disponible/);
    expect(prismaMock.offer.create).not.toHaveBeenCalled();
  });

  it("rechaza un tipo desconocido", async () => {
    expect((await offer({ message: "hola", kind: "CASH" })).status).toBe(400);
  });

  it("crea una propuesta directa sin dinero", async () => {
    const res = await offer({ message: "hola" });
    expect(res.status).toBe(201);
    expect(prismaMock.offer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: "DIRECT", moneyAmountCents: null }),
    });
  });

  it("crea una propuesta con puntos usando el valor de la publicación", async () => {
    expect((await offer({ message: "hola", kind: "POINTS" })).status).toBe(201);
    expect(prismaMock.offer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ kind: "POINTS", pointsAmount: 50, counterListingId: null }),
    });
  });

  it("ignora un pointsAmount menor enviado por el cliente: se paga el valor fijado", async () => {
    await offer({ message: "hola", kind: "POINTS", pointsAmount: 1 });
    expect(prismaMock.offer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ pointsAmount: 50 }),
    });
  });

  it("rechaza el canje si no alcanzan los puntos", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ pointsBalance: 49 });
    const res = await offer({ message: "hola", kind: "POINTS" });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("No tienes puntos suficientes: necesitas 50 y tienes 49");
    expect(prismaMock.offer.create).not.toHaveBeenCalled();
  });

  it("en un canje con puntos no se adjunta publicación a cambio", async () => {
    await offer({ message: "hola", kind: "POINTS", counterListingId: "mia" });
    expect(prismaMock.listing.findUnique).toHaveBeenCalledTimes(1);
    expect(prismaMock.offer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ counterListingId: null }),
    });
  });

  it("avisa al dueño en la campanita con quién propone y qué ofrece", async () => {
    prismaMock.listing.findUnique.mockImplementation(async ({ where }) =>
      where.id === "t1" ? target : { id: "mia", title: "Casco", ownerId: "user-1", status: "ACTIVE" }
    );
    await offer({ message: "hola", counterListingId: "mia" });
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "otro",
        type: "OFFER_RECEIVED",
        message: 'Beto te propuso un trueque por "Bicicleta": ofrece "Casco".',
        link: "/perfil/recibidas",
      },
    });
  });

  it("en un canje con puntos el aviso dice cuántos", async () => {
    await offer({ message: "hola", kind: "POINTS" });
    expect(prismaMock.notification.create.mock.calls[0][0].data.message).toBe(
      'Beto te propuso un trueque por "Bicicleta": ofrece 50 puntos.'
    );
  });

  it("si falla el aviso, la propuesta igual se crea", async () => {
    prismaMock.notification.create.mockRejectedValueOnce(new Error("db"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await offer({ message: "hola" })).status).toBe(201);
  });
});
