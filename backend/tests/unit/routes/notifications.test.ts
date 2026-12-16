import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, authHeader, jsonRequest, routeParams } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { GET } = await import("@/app/api/notifications/route");
const { POST: readAll } = await import("@/app/api/notifications/read-all/route");
const { POST: sendMessage } = await import("@/app/api/matches/[id]/messages/route");
const { POST: reject } = await import("@/app/api/offers/[id]/reject/route");
const { preview } = await import("@/lib/notifications");

const at = (iso: string) => new Date(iso);

describe("GET /api/notifications", () => {
  beforeEach(() => vi.clearAllMocks());

  it("devuelve todas las no leídas y las últimas leídas, de la más nueva a la más vieja", async () => {
    prismaMock.notification.findMany.mockImplementation(async ({ where }) =>
      where.read
        ? [{ id: "r1", read: true, createdAt: at("2026-12-16T10:00:00Z") }]
        : [
            { id: "u2", read: false, createdAt: at("2026-12-16T12:00:00Z") },
            { id: "u1", read: false, createdAt: at("2026-12-16T09:00:00Z") },
          ]
    );
    const res = await GET(new Request("http://test.local/api/notifications", { headers: authHeader() }));
    expect((await res.json()).map((n: { id: string }) => n.id)).toEqual(["u2", "r1", "u1"]);
    expect(prismaMock.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: USER.userId, read: false }, take: 200 })
    );
  });
});

describe("POST /api/notifications/read-all", () => {
  beforeEach(() => vi.clearAllMocks());

  it("sin cuerpo marca todas", async () => {
    await readAll(new Request("http://test.local/api/notifications/read-all", { method: "POST", headers: authHeader() }));
    expect(prismaMock.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: USER.userId, read: false },
      data: { read: true },
    });
  });

  it("con link marca solo las de ese chat", async () => {
    await readAll(jsonRequest("/api/notifications/read-all", { link: "/matches/m1" }));
    expect(prismaMock.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: USER.userId, read: false, link: "/matches/m1" },
      data: { read: true },
    });
  });
});

describe("avisos por mensajes de chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.match.findUnique.mockResolvedValue({ id: "m1", userAId: USER.userId, userBId: "user-9" });
    prismaMock.chatMessage.create.mockImplementation(async ({ data }) => ({ id: "c1", ...data }));
    prismaMock.user.findUnique.mockResolvedValue({ name: "Lucía" });
  });

  const send = (content: string) => sendMessage(jsonRequest("/api/matches/m1/messages", { content }), routeParams({ id: "m1" }));

  it("cada mensaje avisa a la otra persona con un extracto y enlace al chat", async () => {
    expect((await send("¿Nos vemos el sábado en el parque?")).status).toBe(201);
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "user-9",
        type: "CHAT_MESSAGE",
        message: 'Lucía te escribió: "¿Nos vemos el sábado en el parque?"',
        link: "/matches/m1",
      },
    });
  });

  it("varios mensajes generan varios avisos (no se agrupan)", async () => {
    await send("Hola");
    await send("¿Sigue disponible?");
    expect(prismaMock.notification.create).toHaveBeenCalledTimes(2);
  });

  it("no se avisa a quien escribe", async () => {
    await send("Hola");
    expect(prismaMock.notification.create.mock.calls[0][0].data.userId).not.toBe(USER.userId);
  });

  it("recorta mensajes largos", () => {
    expect(preview("a ".repeat(100), 20)).toHaveLength(20);
    expect(preview("a ".repeat(100), 20).endsWith("…")).toBe(true);
    expect(preview("  hola \n  mundo ")).toBe("hola mundo");
  });
});

describe("aviso al rechazar una propuesta", () => {
  it("avisa a quien la envió", async () => {
    vi.clearAllMocks();
    prismaMock.offer.findUnique.mockResolvedValue({
      id: "o1",
      status: "PENDING",
      senderId: "user-9",
      listing: { title: "Bicicleta", ownerId: USER.userId },
    });
    prismaMock.offer.update.mockResolvedValue({ id: "o1", status: "REJECTED" });
    await reject(jsonRequest("/api/offers/o1/reject", {}), routeParams({ id: "o1" }));
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: "user-9", type: "OFFER_REJECTED", link: "/perfil/enviadas" }),
    });
  });
});
