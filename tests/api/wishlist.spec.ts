import { expect, test } from "../support/fixtures";

test.describe("Lista de deseos", () => {
  test("avisa al publicarse algo parecido a lo que el usuario busca", async ({ api }) => {
    const buscador = await api.register("Buscador");
    const vendedor = await api.register("Vendedor");
    const keyword = `Zanfona${Date.now()}`;

    const wish = await api.post("/wishlist", { title: `${keyword} antigua` }, buscador);
    expect(wish.status()).toBe(201);

    const listing = await api.createListing(vendedor, { title: `${keyword} en buen estado` });

    // La notificación se crea en segundo plano tras publicar.
    await expect
      .poll(async () => (await (await api.get("/notifications", buscador)).json()) as { type: string; link: string }[])
      .toEqual(
        expect.arrayContaining([expect.objectContaining({ type: "WISHLIST_MATCH", link: `/catalogo/${listing.id}` })])
      );
  });

  test("exige título", async ({ api, user }) => {
    expect((await api.post("/wishlist", {}, user)).status()).toBe(400);
  });
});
