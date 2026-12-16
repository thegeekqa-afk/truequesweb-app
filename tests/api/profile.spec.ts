import { expectStatus } from "../support/api-client";
import { expect, test } from "../support/fixtures";

test.describe("Perfil: mis publicaciones", () => {
  test("/me/listings devuelve todas mis publicaciones y su conteo por estado", async ({ api, user }) => {
    const a = await api.createListing(user);
    const b = await api.createListing(user);
    await expectStatus(await api.put(`/listings/${b.id}`, { status: "INACTIVE" }, user), 200);

    const res = await api.get("/me/listings", user);
    await expectStatus(res, 200);
    const body = await res.json();
    expect(body.counts).toEqual({ total: 2, active: 1, inactive: 1, traded: 0 });
    expect(body.items.map((l: { id: string }) => l.id)).toEqual([b.id, a.id]);
  });

  test("/me/listings exige sesión", async ({ api }) => {
    expect((await api.get("/me/listings")).status()).toBe(401);
  });

  test("edita los datos y la foto de una publicación propia", async ({ api, user }) => {
    const listing = await api.createListing(user);
    const photo = await api.uploadPhoto(user);
    const res = await api.put(
      `/listings/${listing.id}`,
      { title: "Título editado", wantedExchange: "Un casco", cityName: "Sevilla", imageUrls: [photo] },
      user
    );
    await expectStatus(res, 200);

    const detail = await (await api.get(`/listings/${listing.id}`)).json();
    expect(detail).toMatchObject({ title: "Título editado", wantedExchange: "Un casco", cityName: "Sevilla" });
    expect(detail.images.map((i: { url: string }) => i.url)).toEqual([photo]);
    expect(detail.createdAt).toBe(listing.createdAt);
  });

  test("no deja editar con datos inválidos ni publicaciones ajenas", async ({ api, user }) => {
    const listing = await api.createListing(user);
    expect((await api.put(`/listings/${listing.id}`, { title: " " }, user)).status()).toBe(400);
    expect((await api.put(`/listings/${listing.id}`, { status: "TRADED" }, user)).status()).toBe(400);

    const other = await api.register("Ajeno");
    expect((await api.put(`/listings/${listing.id}`, { title: "Mío" }, other)).status()).toBe(403);
    expect((await api.delete(`/listings/${listing.id}`, other)).status()).toBe(403);
  });

  test("borrar una publicación la quita y rechaza las propuestas que la ofrecían", async ({ api, user }) => {
    const owner = await api.register("Dueña");
    const target = await api.createListing(owner);
    const mine = await api.createListing(user);
    await expectStatus(
      await api.post(`/listings/${target.id}/offers`, { message: "Cambio", counterListingId: mine.id }, user),
      201
    );

    await expectStatus(await api.delete(`/listings/${mine.id}`, user), 200);
    expect((await api.get(`/listings/${mine.id}`)).status()).toBe(404);

    const { sent } = await (await api.get("/offers", user)).json();
    expect(sent[0]).toMatchObject({ status: "REJECTED", counterListing: null });
  });
});

test.describe("Perfil: propuestas", () => {
  test("las recibidas traen fecha y la miniatura de lo ofrecido", async ({ api, user }) => {
    const sender = await api.register("Ofertante");
    const mine = await api.createListing(user);
    const theirs = await api.createListing(sender, { title: "Lo que me ofrecen" });
    const before = Date.now();
    await expectStatus(
      await api.post(`/listings/${mine.id}/offers`, { message: "¿Cambiamos?", counterListingId: theirs.id }, sender),
      201
    );

    const { received } = await (await api.get("/offers", user)).json();
    expect(received).toHaveLength(1);
    const offer = received[0];
    expect(Math.abs(Date.parse(offer.createdAt) - before)).toBeLessThan(2 * 60_000);
    expect(offer.counterListing).toMatchObject({ id: theirs.id, title: "Lo que me ofrecen" });
    expect(offer.counterListing.images).toEqual([{ url: theirs.images[0].url }]);
    expect(offer.listing.images).toEqual([{ url: mine.images[0].url }]);
    expect(offer.sender.name).toBe(sender.user.name);
  });

  test("el trueque híbrido ya no se puede proponer", async ({ api, user }) => {
    const owner = await api.register("Dueño");
    const target = await api.createListing(owner);
    const mine = await api.createListing(user);
    const res = await api.post(
      `/listings/${target.id}/offers`,
      { message: "Te doy esto y dinero", kind: "HYBRID", counterListingId: mine.id, moneyAmountCents: 5000 },
      user
    );
    expect(res.status()).toBe(400);
    expect((await res.json()).error).toMatch(/híbrido/i);
  });
});
