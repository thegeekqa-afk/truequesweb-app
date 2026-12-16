import { expectStatus } from "../../support/api-client";
import { expect, test } from "../../support/fixtures";
import { ProfilePage } from "../pages/ProfilePage";

const DATE = /^\d{1,2} [a-z]{3} \d{4}, \d{2}:\d{2}$/;

test.describe("Perfil", { tag: "@smoke" }, () => {
  test("muestra el número de publicaciones y el menú lateral lleva a cada sección", async ({ page, api, user, loginAs }) => {
    await api.createListing(user, { title: "Lámpara de pie" });
    await api.createListing(user, { title: "Mesa de centro" });
    await loginAs(user);

    const profile = new ProfilePage(page);
    await profile.open();
    await expect(profile.listingsCount).toHaveText("2 publicaciones");

    await profile.sidebarLink(/Mis publicaciones/).click();
    await expect(page).toHaveURL(/\/perfil\/publicaciones$/);
    await expect(profile.myListings).toHaveCount(2);

    await profile.sidebarLink(/Propuestas enviadas/).click();
    await expect(page).toHaveURL(/\/perfil\/enviadas$/);
    await expect(page.getByText("Aún no propones ningún trueque.")).toBeVisible();

    await profile.sidebarLink(/Propuestas recibidas/).click();
    await expect(page.getByRole("heading", { level: 1, name: "Propuestas recibidas" })).toBeVisible();
  });

  test("propuestas recibidas: fecha y miniatura de lo que me ofrecen", async ({ page, api, user, loginAs }) => {
    const sender = await api.register("Ofertante");
    const mine = await api.createListing(user, { title: "Mi guitarra" });
    const theirs = await api.createListing(sender, { title: "Teclado eléctrico" });
    await expectStatus(
      await api.post(`/listings/${mine.id}/offers`, { message: "¿Cambiamos?", counterListingId: theirs.id }, sender),
      201
    );
    await loginAs(user);

    const profile = new ProfilePage(page);
    await profile.open("recibidas");
    const card = profile.offers.first();
    await expect(card).toContainText("Teclado eléctrico");
    await expect(card.locator("time")).toHaveText(DATE);

    const thumb = card.getByRole("img", { name: "Foto de Teclado eléctrico" });
    await expect(thumb).toBeVisible();
    await expect(thumb).toHaveJSProperty("complete", true);
    expect(await thumb.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test("editar una publicación desde el perfil", async ({ page, api, user, loginAs }) => {
    await api.createListing(user, { title: "Silla vieja" });
    await loginAs(user);

    const profile = new ProfilePage(page);
    await profile.open("publicaciones");
    await page.getByRole("link", { name: "Editar Silla vieja" }).click();
    await expect(page.getByRole("heading", { name: "Editar publicación" })).toBeVisible();
    await expect(page.getByLabel("Título")).toHaveValue("Silla vieja");

    await page.getByLabel("Título").fill("Silla restaurada");
    await page.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(page).toHaveURL(/\/perfil\/publicaciones$/);
    await expect(profile.myListings.first()).toContainText("Silla restaurada");
  });

  test("borrar una publicación desde el perfil (con confirmación)", async ({ page, api, user, loginAs }) => {
    await api.createListing(user, { title: "Radio antigua" });
    await api.createListing(user, { title: "Cafetera" });
    await loginAs(user);

    const profile = new ProfilePage(page);
    await profile.open("publicaciones");
    await expect(profile.myListings).toHaveCount(2);
    await profile.deleteListing("Radio antigua");

    await expect(profile.myListings).toHaveCount(1);
    await expect(page.getByText("Radio antigua")).toHaveCount(0);
    await expect(profile.listingsCount).toHaveText("1 publicación");
  });
});

test.describe("Aceptar un trueque", { tag: "@smoke" }, () => {
  test("lleva el trueque a Matches con su fecha, el chat y 10 puntos para cada uno", async ({ page, api, user, loginAs }) => {
    const sender = await api.register("Ofertante");
    const mine = await api.createListing(user, { title: "Tabla de surf" });
    const theirs = await api.createListing(sender, { title: "Bicicleta plegable" });
    await expectStatus(
      await api.post(`/listings/${mine.id}/offers`, { message: "¿Te sirve?", counterListingId: theirs.id }, sender),
      201
    );
    await loginAs(user);

    const profile = new ProfilePage(page);
    await profile.open("recibidas");
    await profile.offers.first().getByRole("button", { name: "Aceptar" }).click();

    const status = page.getByRole("status");
    await expect(status).toContainText("¡Trueque aceptado! Ambos ganaron 10 puntos");
    await expect(page.getByText("10 pts", { exact: true }).first()).toBeVisible();

    await status.getByRole("link", { name: /Ir al chat/ }).click();
    await expect(page).toHaveURL(/\/matches\/[\w-]+$/);
    await expect(page.getByText(/Trueque aceptado el/)).toBeVisible();
    await expect(page.locator("time").first()).toHaveText(DATE);
    await expect(page.getByText("Recibes")).toBeVisible();
    await expect(page.getByText("Bicicleta plegable").first()).toBeVisible();
    await expect(page.getByText(/Acepté tu propuesta/)).toBeVisible();

    await page.getByPlaceholder("Escribe un mensaje...").fill("¿Nos vemos el sábado?");
    await page.getByRole("button", { name: /Enviar/ }).click();
    await expect(page.getByText("¿Nos vemos el sábado?")).toBeVisible();

    await page.goto("/matches");
    const item = page.getByTestId("match-item").first();
    await expect(item).toContainText(sender.user.name);
    await expect(item).toContainText("Trueque");
    await expect(item.locator("time")).toHaveText(DATE);
  });
});

test.describe("Campanita de notificaciones", { tag: "@smoke" }, () => {
  test("muestra todas las notificaciones: propuesta, match y cada mensaje", async ({ page, api, user, loginAs }) => {
    const other = await api.register("Carla");
    const mine = await api.createListing(user, { title: "Microscopio" });
    const theirs = await api.createListing(other, { title: "Telescopio" });
    await expectStatus(await api.post(`/listings/${mine.id}/offers`, { message: "Hola", counterListingId: theirs.id }, other), 201);
    await api.like(user, theirs.id);
    const { matchId } = await api.like(other, mine.id);
    for (const content of ["¡Hola!", "¿Cambiamos?"]) {
      await expectStatus(await api.post(`/matches/${matchId}/messages`, { content }, other), 201);
    }
    await loginAs(user);

    await page.goto("/");
    const bell = page.getByRole("button", { name: /^Notificaciones/ });
    await expect(bell).toHaveAccessibleName("Notificaciones (4 sin leer)");
    await bell.click();

    const panel = page.getByRole("dialog", { name: "Notificaciones" });
    const items = panel.getByTestId("notification");
    await expect(items).toHaveCount(4);
    await expect(items.nth(0)).toContainText('te escribió: "¿Cambiamos?"');
    await expect(items.nth(1)).toContainText('te escribió: "¡Hola!"');
    await expect(panel).toContainText("Nuevo match");
    await expect(panel).toContainText('te propuso un trueque por "Microscopio"');

    await items.nth(0).click();
    await expect(page).toHaveURL(new RegExp(`/matches/${matchId}$`));
    // Ver el chat deja leídos sus avisos (mensajes y match): queda la propuesta.
    await expect(bell).toHaveAccessibleName("Notificaciones (1 sin leer)");
  });
});
