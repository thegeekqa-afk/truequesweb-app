import { uid } from "../../support/data";
import { expectStatus } from "../../support/api-client";
import { expect, test } from "../../support/fixtures";

test.describe("Mis deseos", { tag: "@smoke" }, () => {
  test("el corazón guarda el artículo en Mis deseos › Artículos que me gustaron", async ({ page, api, user, loginAs }) => {
    const owner = await api.register("Dueño");
    const listing = await api.createListing(owner, { title: `Tocadiscos ${uid()}` });
    await loginAs(user);

    await page.goto(`/catalogo/${listing.id}`);
    await page.getByRole("button", { name: "Me gusta" }).click();
    await expect(page.getByRole("button", { name: "Te gusta" })).toHaveAttribute("aria-pressed", "true");

    // Al volver, el corazón sigue marcado.
    await page.reload();
    await expect(page.getByRole("button", { name: "Te gusta" })).toBeVisible();

    await page.goto("/deseos");
    const menu = page.getByRole("navigation", { name: "Secciones de mis deseos" });
    await menu.getByRole("link", { name: /Artículos que me gustaron/ }).click();
    await expect(page).toHaveURL(/\/deseos\/me-gustan$/);
    const card = page.getByTestId("liked-listing").filter({ hasText: listing.title });
    await expect(card).toBeVisible();
    await expect(card.getByRole("button", { name: `Eliminar ${listing.title} de mis me gusta` })).toBeVisible();
  });

  test("al escribir un deseo sugiere publicaciones de mi ciudad con esa palabra", async ({ page, api, loginAs }) => {
    const madrid = await api.cityId("España", "Madrid");
    const me = await api.register("Busca", { cityId: madrid });
    const other = await api.register("Vende");
    const word = `zx${uid()}`;
    const match = await api.createListing(other, { title: `Guitarra ${word}`, country: "España", cityName: "Madrid" });
    await api.createListing(other, { title: `Guitarra ${word} Bilbao`, country: "España", cityName: "Bilbao" });
    await loginAs(me);

    await page.goto("/deseos");
    await page.getByLabel("Qué buscas").fill(`guitarra ${word}`);
    const box = page.getByRole("region", { name: "Publicaciones que coinciden" });
    await expect(box).toContainText("Madrid, España");
    await expect(box.getByTestId("wishlist-suggestion")).toHaveCount(1);
    await expect(box.getByRole("link", { name: new RegExp(match.title) })).toHaveAttribute("href", `/catalogo/${match.id}`);

    await page.getByLabel("Qué buscas").fill(`nada-${word}`);
    await expect(box).toBeHidden();
  });
});

test.describe("Proponer con puntos", { tag: "@smoke" }, () => {
  test("si la publicación pide puntos y tengo saldo, puedo usarlos; al aceptar se descuentan", async ({ page, api, user: seller, loginAs }) => {
    const buyer = await api.register("Comprador");
    // El comprador gana 10 puntos con un primer trueque aceptado.
    const first = await api.createListing(seller);
    const firstOffer = await api.post(`/listings/${first.id}/offers`, { message: "Hola" }, buyer);
    await expectStatus(firstOffer, 201);
    await expectStatus(await api.post(`/offers/${(await firstOffer.json()).id}/accept`, {}, seller), 200);

    const forSale = await api.createListing(seller, { title: `Libro ${uid()}`, allowPoints: true, pointsValue: 6 });
    await loginAs(buyer);
    await page.goto(`/catalogo/${forSale.id}`);

    const usePoints = page.getByRole("radio", { name: /Usar mis puntos \(6 pts\)/ });
    await expect(usePoints).toContainText("Tienes 10 pts disponibles");
    await usePoints.click();
    await expect(usePoints).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("points-hint")).toHaveText(
      "Si el dueño acepta, se descontarán 6 pts de tu saldo (te quedarían 4 pts) y pasarán a su perfil."
    );
    await page.getByRole("button", { name: "Enviar propuesta" }).click();
    await expect(page.getByText(/Tu propuesta fue enviada!.*se descontarán 6 pts/)).toBeVisible();

    const { received } = await (await api.get("/offers", seller)).json();
    const offer = received.find((o: { listing: { id: string } }) => o.listing.id === forSale.id);
    expect(offer).toMatchObject({ kind: "POINTS", pointsAmount: 6 });
    await expectStatus(await api.post(`/offers/${offer.id}/accept`, {}, seller), 200);
    // 10 - 6 del canje + 10 de bono por el trueque.
    expect((await (await api.get("/auth/me", buyer)).json()).pointsBalance).toBe(14);
  });

  test("una publicación que solo acepta puntos arranca con esa opción", async ({ page, api, user, loginAs }) => {
    const owner = await api.register("Dueño");
    const listing = await api.createListing(owner, { allowPoints: true, pointsValue: 50 });
    await expectStatus(await api.put(`/listings/${listing.id}`, { allowDirectTrade: false }, owner), 200);
    await loginAs(user);
    await page.goto(`/catalogo/${listing.id}`);
    await expect(page.getByRole("radio", { name: /Usar mis puntos/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("points-hint")).toHaveText("Te faltan 50 puntos para este canje.");
    await expect(page.getByRole("button", { name: "Enviar propuesta" })).toBeDisabled();
  });
});

test.describe("Perfil", { tag: "@smoke" }, () => {
  test("Mis datos muestra la cuenta y confirma al guardar", async ({ page, user, loginAs }) => {
    await loginAs(user);
    await page.goto("/perfil");
    await page.getByRole("navigation", { name: "Secciones del perfil" }).getByRole("link", { name: "Mis datos" }).click();
    await expect(page).toHaveURL(/\/perfil\/datos$/);
    await expect(page.getByLabel("Nombre")).toHaveValue(user.user.name);
    await expect(page.getByLabel("Correo")).toHaveValue(user.user.email);
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByRole("status")).toHaveText("Tus datos se guardaron correctamente.");
  });

  test("las propuestas enviadas muestran a quién se las envié", async ({ page, api, user, loginAs }) => {
    const owner = await api.register("Propietaria");
    const target = await api.createListing(owner, { title: `Radio ${uid()}` });
    await expectStatus(await api.post(`/listings/${target.id}/offers`, { message: "Hola" }, user), 201);
    await loginAs(user);
    await page.goto("/perfil/enviadas");
    await expect(page.getByTestId("offer-card").first()).toContainText(`Pediste ${target.title} a ${owner.user.name}`);
  });
});

test.describe("Descubrir", { tag: "@smoke" }, () => {
  test("indica que muestra publicaciones del país del usuario", async ({ page, api, loginAs }) => {
    const me = await api.register("Explora", { cityId: await api.cityId("Chile", "Santiago") });
    await loginAs(me);
    await page.goto("/descubrir");
    await expect(page.getByTestId("discover-country")).toHaveText(/Publicaciones de Chile/);
  });
});
