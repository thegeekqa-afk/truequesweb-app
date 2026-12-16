import { expect, test } from "../support/fixtures";

test.describe("Likes, matches y chat", () => {
  test("el match nace del interés mutuo y guarda ambos artículos", async ({ api }) => {
    const ana = await api.register("Ana");
    const beto = await api.register("Beto");
    const bici = await api.createListing(ana, { title: "Bicicleta QA" });
    const camara = await api.createListing(beto, { title: "Cámara QA" });

    const first = await api.like(beto, bici.id);
    expect(first).toMatchObject({ liked: true, matched: false, newMatch: false, match: null });

    const second = await api.like(ana, camara.id);
    expect(second).toMatchObject({
      matched: true,
      newMatch: true,
      match: {
        otherUserId: beto.user.id,
        myListing: { id: bici.id, title: "Bicicleta QA", imageUrl: expect.stringContaining("/uploads/") },
        theirListing: { id: camara.id, title: "Cámara QA" },
      },
    });

    // Repetir el like no vuelve a disparar la animación.
    const again = await api.like(ana, camara.id);
    expect(again).toMatchObject({ matched: true, newMatch: false, matchId: second.matchId });

    // Cada lado ve "su" artículo y el "del otro" invertidos.
    const fromBeto = await (await api.get(`/matches/${second.matchId}`, beto)).json();
    expect(fromBeto).toMatchObject({
      otherUser: { id: ana.user.id },
      myListing: { title: "Cámara QA" },
      theirListing: { title: "Bicicleta QA" },
    });

    const list = await (await api.get("/matches", beto)).json();
    expect(list).toEqual([expect.objectContaining({ id: second.matchId, lastMessage: null })]);
  });

  test("no se puede dar like a una publicación propia", async ({ api, user }) => {
    const mine = await api.createListing(user);
    expect((await api.post("/likes", { listingId: mine.id }, user)).status()).toBe(400);
  });

  test("solo los participantes ven y escriben en el chat", async ({ api }) => {
    const ana = await api.register("Ana");
    const beto = await api.register("Beto");
    const intruso = await api.register("Intruso");
    const a = await api.createListing(ana);
    const b = await api.createListing(beto);
    await api.like(beto, a.id);
    const { matchId } = await api.like(ana, b.id);

    const sent = await api.post(`/matches/${matchId}/messages`, { content: "¡Hola! ¿Cambiamos?" }, ana);
    expect(sent.status()).toBe(201);
    expect((await api.post(`/matches/${matchId}/messages`, { content: "  " }, ana)).status()).toBe(400);

    const messages = await (await api.get(`/matches/${matchId}/messages`, beto)).json();
    expect(messages).toEqual([expect.objectContaining({ senderId: ana.user.id, content: "¡Hola! ¿Cambiamos?" })]);

    expect((await api.get(`/matches/${matchId}`, intruso)).status()).toBe(404);
    expect((await api.get(`/matches/${matchId}/messages`, intruso)).status()).toBe(404);
    expect((await api.post(`/matches/${matchId}/messages`, { content: "spam" }, intruso)).status()).toBe(404);
  });

  test("descubrir excluye publicaciones propias y ya likeadas", async ({ api }) => {
    const ana = await api.register("Ana");
    const beto = await api.register("Beto");
    const own = await api.createListing(ana);
    const liked = await api.createListing(beto);
    await api.like(ana, liked.id);

    const res = await api.get("/discover", ana);
    expect(res.status()).toBe(200);
    const ids = (await res.json()).map((l: { id: string }) => l.id);
    expect(ids).not.toContain(own.id);
    expect(ids).not.toContain(liked.id);
  });

  test("el match notifica a ambos usuarios con los nombres de los artículos", async ({ api }) => {
    const ana = await api.register("Ana");
    const beto = await api.register("Beto");
    const a = await api.createListing(ana, { title: "Guitarra QA" });
    const b = await api.createListing(beto, { title: "Teclado QA" });
    await api.like(beto, a.id);
    await api.like(ana, b.id);

    for (const session of [ana, beto]) {
      const notifications = await (await api.get("/notifications", session)).json();
      expect(notifications).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ type: "MATCH_FOUND", message: expect.stringContaining('"Guitarra QA" ↔ "Teclado QA"') }),
        ])
      );
    }
  });
});
