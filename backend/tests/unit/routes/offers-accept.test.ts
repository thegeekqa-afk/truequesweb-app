import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, jsonRequest, routeParams } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { POST } = await import("@/app/api/offers/[id]/accept/route");
const { TRADE_BONUS_POINTS } = await import("@/lib/trades");

const OWNER = USER.userId; // "user-1": quien acepta
const SENDER = "user-9";

function makeOffer(overrides: Record<string, unknown> = {}) {
  return {
    id: "o1",
    kind: "DIRECT",
    status: "PENDING",
    senderId: SENDER,
    pointsAmount: null,
    listingId: "mine",
    counterListingId: "theirs",
    listing: { id: "mine", title: "Bicicleta", ownerId: OWNER, status: "ACTIVE" },
    counterListing: { id: "theirs", title: "Cámara", status: "ACTIVE" },
    ...overrides,
  };
}

const accept = () => POST(jsonRequest("/api/offers/o1/accept", {}), routeParams({ id: "o1" }));

/** Movimientos de puntos registrados: [usuario, cantidad, motivo]. */
const ledger = () =>
  prismaMock.pointsLedgerEntry.create.mock.calls.map(([{ data }]) => [data.userId, data.amount, data.reason]);

describe("POST /api/offers/:id/accept", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.offer.findUnique.mockResolvedValue(makeOffer());
    prismaMock.offer.update.mockImplementation(async ({ data }) => ({ id: "o1", ...data }));
    prismaMock.match.upsert.mockResolvedValue({ id: "m1" });
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({ pointsBalance: 100 });
  });

  it("abre el match del trueque con ambos artículos y la fecha", async () => {
    const res = await accept();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ status: "ACCEPTED", matchId: "m1", bonusPoints: 10 });

    // Par ordenado: "user-1" < "user-9" → A es quien acepta.
    const args = prismaMock.match.upsert.mock.calls[0][0];
    expect(args.where).toEqual({ userAId_userBId: { userAId: OWNER, userBId: SENDER } });
    expect(args.create).toMatchObject({ listingAId: "mine", listingBId: "theirs", offerId: "o1", tradePoints: null });
    expect(args.create.tradedAt).toBeInstanceOf(Date);
    // Si ya tenían match por "me gusta", se reutiliza con los datos del trueque.
    expect(args.update).toMatchObject({ listingAId: "mine", listingBId: "theirs", offerId: "o1" });
  });

  it("deja un primer mensaje en el chat para coordinar", async () => {
    await accept();
    expect(prismaMock.chatMessage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ matchId: "m1", senderId: OWNER, content: expect.stringContaining('"Bicicleta" ↔ "Cámara"') }),
    });
  });

  it(`abona ${TRADE_BONUS_POINTS} puntos a cada persona`, async () => {
    await accept();
    expect(TRADE_BONUS_POINTS).toBe(10);
    expect(ledger()).toEqual([
      [OWNER, 10, "Bono por trueque: Bicicleta"],
      [SENDER, 10, "Bono por trueque: Bicicleta"],
    ]);
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: OWNER }, data: { pointsBalance: { increment: 10 } } });
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: SENDER }, data: { pointsBalance: { increment: 10 } } });
  });

  it("marca ambos artículos como intercambiados y rechaza las otras propuestas por ellos", async () => {
    await accept();
    expect(prismaMock.listing.update).toHaveBeenCalledWith({ where: { id: "mine" }, data: { status: "TRADED" } });
    expect(prismaMock.listing.update).toHaveBeenCalledWith({ where: { id: "theirs" }, data: { status: "TRADED" } });
    expect(prismaMock.offer.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: "PENDING",
          OR: [{ listingId: { in: ["mine", "theirs"] } }, { counterListingId: { in: ["mine", "theirs"] } }],
        }),
      })
    );
  });

  it("avisa a quien propuso con enlace al chat", async () => {
    await accept();
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: SENDER, type: "OFFER_ACCEPTED", link: "/matches/m1" }),
    });
  });

  it("canje con puntos: pasan del comprador al dueño, más el bono para ambos", async () => {
    prismaMock.offer.findUnique.mockResolvedValue(
      makeOffer({ kind: "POINTS", pointsAmount: 40, counterListingId: null, counterListing: null })
    );
    expect((await accept()).status).toBe(200);
    expect(ledger()).toEqual([
      [SENDER, -40, "Canje: Bicicleta"],
      [OWNER, 40, "Entrega: Bicicleta"],
      [OWNER, 10, "Bono por trueque: Bicicleta"],
      [SENDER, 10, "Bono por trueque: Bicicleta"],
    ]);
    const args = prismaMock.match.upsert.mock.calls[0][0];
    expect(args.create).toMatchObject({ listingAId: "mine", listingBId: null, tradePoints: 40 });
    expect(prismaMock.chatMessage.create.mock.calls[0][0].data.content).toContain('"Bicicleta" ↔ 40 puntos');
  });

  it("409 si a quien compra ya no le alcanzan los puntos (no se abre match)", async () => {
    prismaMock.offer.findUnique.mockResolvedValue(
      makeOffer({ kind: "POINTS", pointsAmount: 40, counterListingId: null, counterListing: null })
    );
    prismaMock.user.findUniqueOrThrow.mockResolvedValue({ pointsBalance: 39 });
    expect((await accept()).status).toBe(409);
    expect(prismaMock.match.upsert).not.toHaveBeenCalled();
  });

  it("409 si la publicación ofrecida ya no está disponible", async () => {
    prismaMock.offer.findUnique.mockResolvedValue(
      makeOffer({ counterListing: { id: "theirs", title: "Cámara", status: "TRADED" } })
    );
    expect((await accept()).status).toBe(409);
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("403 si no eres el dueño y 409 si ya se respondió", async () => {
    prismaMock.offer.findUnique.mockResolvedValue(makeOffer({ listing: { id: "mine", title: "B", ownerId: "otro", status: "ACTIVE" } }));
    expect((await accept()).status).toBe(403);
    prismaMock.offer.findUnique.mockResolvedValue(makeOffer({ status: "ACCEPTED" }));
    expect((await accept()).status).toBe(409);
  });
});
