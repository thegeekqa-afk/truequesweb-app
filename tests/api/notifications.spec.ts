import { expectStatus, type Session, type TruequesApi } from "../support/api-client";
import { expect, test } from "../support/fixtures";

type Notification = { id: string; type: string; message: string; link: string | null; read: boolean };

async function notificationsOf(api: TruequesApi, session: Session): Promise<Notification[]> {
  const res = await api.get("/notifications", session);
  await expectStatus(res, 200);
  return res.json();
}

test.describe("Notificaciones (campanita)", () => {
  test("una propuesta recibida avisa al dueño con quién propone y qué ofrece", async ({ api, user: owner }) => {
    const sender = await api.register("Proponente");
    const mine = await api.createListing(owner, { title: "Kayak" });
    const theirs = await api.createListing(sender, { title: "Carpa" });
    await expectStatus(
      await api.post(`/listings/${mine.id}/offers`, { message: "Hola", counterListingId: theirs.id }, sender),
      201
    );

    const [n] = await notificationsOf(api, owner);
    expect(n).toMatchObject({
      type: "OFFER_RECEIVED",
      read: false,
      link: "/perfil/recibidas",
      message: `${sender.user.name} te propuso un trueque por "Kayak": ofrece "Carpa".`,
    });
    expect(await notificationsOf(api, sender)).toHaveLength(0);
  });

  test("un match de artículos avisa a ambas personas", async ({ api, user: ana }) => {
    const beto = await api.register("Beto");
    const anaItem = await api.createListing(ana);
    const betoItem = await api.createListing(beto);
    await api.like(ana, betoItem.id);
    const { matchId } = await api.like(beto, anaItem.id);

    for (const who of [ana, beto]) {
      const matches = (await notificationsOf(api, who)).filter((n) => n.type === "MATCH_FOUND");
      expect(matches).toEqual([expect.objectContaining({ read: false, link: `/matches/${matchId}` })]);
    }
  });

  test("cada mensaje del chat llega como aviso aparte y todos se listan", async ({ api, user: ana }) => {
    const beto = await api.register("Beto");
    const anaItem = await api.createListing(ana);
    const betoItem = await api.createListing(beto);
    await api.like(ana, betoItem.id);
    const { matchId } = await api.like(beto, anaItem.id);

    for (const content of ["Hola Ana", "¿Sigue disponible?", "Puedo el sábado"]) {
      await expectStatus(await api.post(`/matches/${matchId}/messages`, { content }, beto), 201);
    }

    const chat = (await notificationsOf(api, ana)).filter((n) => n.type === "CHAT_MESSAGE");
    expect(chat.map((n) => n.message)).toEqual([
      `${beto.user.name} te escribió: "Puedo el sábado"`,
      `${beto.user.name} te escribió: "¿Sigue disponible?"`,
      `${beto.user.name} te escribió: "Hola Ana"`,
    ]);
    expect(chat.every((n) => !n.read && n.link === `/matches/${matchId}`)).toBe(true);
    // Quien escribe no recibe avisos de sus propios mensajes.
    expect((await notificationsOf(api, beto)).filter((n) => n.type === "CHAT_MESSAGE")).toHaveLength(0);

    // Al abrir el chat se marcan leídos solo los avisos de ese chat (mensajes y el match).
    const offer = await api.createListing(ana, { title: "Otra cosa" });
    await expectStatus(await api.post(`/listings/${offer.id}/offers`, { message: "Hola" }, beto), 201);
    await expectStatus(await api.post("/notifications/read-all", { link: `/matches/${matchId}` }, ana), 200);
    const after = await notificationsOf(api, ana);
    expect(after.filter((n) => n.link === `/matches/${matchId}`).every((n) => n.read)).toBe(true);
    expect(after.find((n) => n.type === "OFFER_RECEIVED")?.read).toBe(false);
  });

  test("rechazar una propuesta avisa a quien la envió", async ({ api, user: owner }) => {
    const sender = await api.register("Proponente");
    const mine = await api.createListing(owner, { title: "Dron" });
    const offer = await (await api.post(`/listings/${mine.id}/offers`, { message: "Hola" }, sender)).json();
    await expectStatus(await api.post(`/offers/${offer.id}/reject`, {}, owner), 200);
    const [n] = await notificationsOf(api, sender);
    expect(n).toMatchObject({ type: "OFFER_REJECTED", message: 'Rechazaron tu propuesta por "Dron".' });
  });
});
