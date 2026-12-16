import { uid } from "../support/data";
import { expectStatus } from "../support/api-client";
import { expect, test } from "../support/fixtures";

type ListingLite = { id: string; title: string; country: string; cityName: string; city: { country: string } | null };

test.describe("Artículos que me gustaron", () => {
  test("lo que marco con el corazón aparece en mi lista, el más reciente primero", async ({ api, user }) => {
    const owner = await api.register("Dueña");
    const first = await api.createListing(owner, { title: "Lámpara" });
    const second = await api.createListing(owner, { title: "Tetera" });
    await api.like(user, first.id);
    await api.like(user, second.id);

    const res = await api.get("/likes", user);
    await expectStatus(res, 200);
    const liked = await res.json();
    expect(liked.map((l: ListingLite) => l.title)).toEqual(["Tetera", "Lámpara"]);
    expect(liked[0]).toMatchObject({ owner: { name: owner.user.name }, likedAt: expect.any(String) });
    expect(await (await api.get("/likes", owner)).json()).toEqual([]);
  });

  test("requiere sesión", async ({ api }) => {
    await expectStatus(await api.get("/likes"), 401);
  });
});

test.describe("Sugerencias al agregar un deseo", () => {
  test("solo muestra publicaciones de mi país y ciudad que contienen la palabra clave", async ({ api }) => {
    const madrid = await api.cityId("España", "Madrid");
    const me = await api.register("Busca", { cityId: madrid });
    const other = await api.register("Vende");
    const word = `zx${uid()}`;

    const match = await api.createListing(other, { title: `Bicicleta ${word}`, country: "España", cityName: "Madrid" });
    await api.createListing(other, { title: `Bicicleta ${word} lejos`, country: "España", cityName: "Barcelona" });
    await api.createListing(other, { title: `Bicicleta ${word} otro país`, country: "México", cityName: "Madrid" });
    await api.createListing(other, { title: "Sin la palabra", country: "España", cityName: "Madrid" });
    await api.createListing(me, { title: `Mía ${word}`, country: "España", cityName: "Madrid" });

    const res = await api.get(`/wishlist/suggestions?q=${encodeURIComponent(`bicicleta ${word}`)}`, me);
    await expectStatus(res, 200);
    const body = await res.json();
    expect(body.city).toMatchObject({ name: "Madrid", country: "España" });
    expect(body.items.map((l: ListingLite) => l.id)).toEqual([match.id]);
  });

  test("con la ciudad elegida en el formulario busca allí", async ({ api, user }) => {
    const barcelona = await api.cityId("España", "Barcelona");
    const other = await api.register("Vende");
    const word = `zx${uid()}`;
    const there = await api.createListing(other, { title: `Teclado ${word}`, country: "España", cityName: "Barcelona" });

    const res = await api.get(`/wishlist/suggestions?q=${word}&cityId=${barcelona}`, user);
    expect((await res.json()).items.map((l: ListingLite) => l.id)).toEqual([there.id]);
  });

  test("sin ciudad registrada ni elegida no sugiere nada", async ({ api, user }) => {
    const res = await api.get("/wishlist/suggestions?q=bicicleta", user);
    expect(await res.json()).toEqual({ city: null, items: [] });
  });
});

test.describe("Descubrir", () => {
  test("solo trae publicaciones del país donde está registrado el usuario", async ({ api }) => {
    const cdmx = await api.cityId("México", "Ciudad de México");
    const me = await api.register("Explora", { cityId: cdmx });
    const other = await api.register("Publica");
    const mx = await api.createListing(other, { title: `Sombrero ${uid()}`, country: "México", cityName: "Guadalajara" });
    await api.createListing(other, { title: `Abanico ${uid()}`, country: "España", cityName: "Sevilla" });

    const res = await api.get("/discover", me);
    await expectStatus(res, 200);
    const deck: ListingLite[] = await res.json();
    expect(deck.length).toBeGreaterThan(0);
    for (const l of deck) expect(l.country === "México" || l.city?.country === "México", l.title).toBe(true);
    expect(deck.map((l) => l.id)).toContain(mx.id);
  });
});

test.describe("Publicar sin descripción", () => {
  test("la descripción es opcional", async ({ api, user }) => {
    const listing = await api.createListing(user, { description: undefined });
    expect(listing.description).toBe("");
    const res = await api.put(`/listings/${listing.id}`, { description: "" }, user);
    await expectStatus(res, 200);
  });
});

test.describe("Propuestas enviadas", () => {
  test("incluyen el nombre del dueño de la publicación", async ({ api, user }) => {
    const owner = await api.register("Propietaria");
    const target = await api.createListing(owner, { title: "Radio antigua" });
    await expectStatus(await api.post(`/listings/${target.id}/offers`, { message: "Hola" }, user), 201);
    const { sent } = await (await api.get("/offers", user)).json();
    expect(sent[0].listing).toMatchObject({ title: "Radio antigua", owner: { name: owner.user.name } });
  });
});
