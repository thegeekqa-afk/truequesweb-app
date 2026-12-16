import { expectStatus, type Session, type TruequesApi } from "../support/api-client";
import { expect, test } from "../support/fixtures";

const BONUS = 10;

async function balance(api: TruequesApi, session: Session) {
  return (await (await api.get("/auth/me", session)).json()).pointsBalance as number;
}

async function propose(api: TruequesApi, from: Session, listingId: string, body: Record<string, unknown>) {
  const res = await api.post(`/listings/${listingId}/offers`, { message: "¿Cambiamos?", ...body }, from);
  await expectStatus(res, 201);
  return (await res.json()).id as string;
}

async function accept(api: TruequesApi, owner: Session, offerId: string) {
  const res = await api.post(`/offers/${offerId}/accept`, {}, owner);
  await expectStatus(res, 200);
  return res.json();
}

test.describe("Trueques aceptados", () => {
  test("aceptar abre el chat en Matches para ambos, con la fecha del trueque", async ({ api, user: owner }) => {
    const sender = await api.register("Proponente");
    const mine = await api.createListing(owner, { title: "Patineta" });
    const theirs = await api.createListing(sender, { title: "Casco" });
    const offerId = await propose(api, sender, mine.id, { counterListingId: theirs.id });

    const before = Date.now();
    const result = await accept(api, owner, offerId);
    expect(result).toMatchObject({ status: "ACCEPTED", matchId: expect.any(String), bonusPoints: BONUS });

    for (const [viewer, myTitle, theirTitle] of [
      [owner, "Patineta", "Casco"],
      [sender, "Casco", "Patineta"],
    ] as const) {
      const matches = await (await api.get("/matches", viewer)).json();
      const match = matches.find((m: { id: string }) => m.id === result.matchId);
      expect(match, `match visible para ${viewer.user.name}`).toBeTruthy();
      expect(match.myListing.title).toBe(myTitle);
      expect(match.theirListing.title).toBe(theirTitle);
      expect(Math.abs(Date.parse(match.tradedAt) - before)).toBeLessThan(2 * 60_000);
    }

    const messages = await (await api.get(`/matches/${result.matchId}/messages`, sender)).json();
    expect(messages[0]).toMatchObject({ senderId: owner.user.id, content: expect.stringContaining("Acepté tu propuesta") });
    await expectStatus(await api.post(`/matches/${result.matchId}/messages`, { content: "¡Genial! ¿El sábado?" }, sender), 201);

    const { sent } = await (await api.get("/offers", sender)).json();
    expect(sent[0]).toMatchObject({ status: "ACCEPTED", match: { id: result.matchId } });
    for (const id of [mine.id, theirs.id]) {
      expect((await (await api.get(`/listings/${id}`)).json()).status).toBe("TRADED");
    }
  });

  test(`cada persona recibe ${BONUS} puntos al aceptarse el trueque`, async ({ api, user: owner }) => {
    const sender = await api.register("Proponente");
    const mine = await api.createListing(owner);
    const offerId = await propose(api, sender, mine.id, {});
    const [ownerBefore, senderBefore] = [await balance(api, owner), await balance(api, sender)];

    await accept(api, owner, offerId);

    expect(await balance(api, owner)).toBe(ownerBefore + BONUS);
    expect(await balance(api, sender)).toBe(senderBefore + BONUS);
    const ledger = await (await api.get("/points/ledger", sender)).json();
    expect(ledger).toEqual(
      expect.arrayContaining([expect.objectContaining({ amount: BONUS, reason: expect.stringMatching(/^Bono por trueque/) })])
    );
  });

  test("si ya tenían match por «me gusta», el trueque usa el mismo chat", async ({ api, user: owner }) => {
    const sender = await api.register("Proponente");
    const mine = await api.createListing(owner);
    const theirs = await api.createListing(sender);
    await api.like(owner, theirs.id);
    const liked = await api.like(sender, mine.id);
    expect(liked.newMatch).toBe(true);

    const offerId = await propose(api, sender, mine.id, { counterListingId: theirs.id });
    const result = await accept(api, owner, offerId);
    expect(result.matchId).toBe(liked.matchId);
    const detail = await (await api.get(`/matches/${result.matchId}`, owner)).json();
    expect(detail.tradedAt).toEqual(expect.any(String));
  });
});

test.describe("Canje con puntos", () => {
  test("los puntos salen del perfil de quien compra y pasan al del dueño", async ({ api, user: seller }) => {
    const buyer = await api.register("Comprador");
    // El comprador gana sus primeros puntos con un trueque directo.
    const first = await api.createListing(seller);
    await accept(api, seller, await propose(api, buyer, first.id, {}));
    const buyerPoints = await balance(api, buyer);
    expect(buyerPoints).toBeGreaterThanOrEqual(BONUS);

    const price = BONUS;
    const forSale = await api.createListing(seller, { title: "Libro de cocina", allowPoints: true, pointsValue: price });
    const sellerBefore = await balance(api, seller);
    const offerId = await propose(api, buyer, forSale.id, { kind: "POINTS", pointsAmount: 1 });

    // Proponer no descuenta nada todavía.
    expect(await balance(api, buyer)).toBe(buyerPoints);

    const result = await accept(api, seller, offerId);
    expect(await balance(api, buyer)).toBe(buyerPoints - price + BONUS);
    expect(await balance(api, seller)).toBe(sellerBefore + price + BONUS);

    const ledger = await (await api.get("/points/ledger", buyer)).json();
    expect(ledger).toEqual(expect.arrayContaining([expect.objectContaining({ amount: -price, reason: "Canje: Libro de cocina" })]));

    const match = await (await api.get(`/matches/${result.matchId}`, buyer)).json();
    expect(match).toMatchObject({ tradePoints: price, myListing: null, theirListing: { title: "Libro de cocina" } });
  });

  test("no se puede proponer un canje sin puntos suficientes", async ({ api, user: seller }) => {
    const buyer = await api.register("Sin puntos");
    const forSale = await api.createListing(seller, { allowPoints: true, pointsValue: 500 });
    const res = await api.post(`/listings/${forSale.id}/offers`, { message: "Lo quiero", kind: "POINTS" }, buyer);
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toMatch(/No tienes puntos suficientes: necesitas 500 y tienes \d+/);
  });
});
