import { uid } from "../../support/data";
import { expect, test } from "../../support/fixtures";
import { CreateListingPage, type ItemForm } from "../pages/CreateListingPage";

test.describe("Publicar", { tag: "@smoke" }, () => {
  test.beforeEach(async ({ loginAs, user }) => {
    await loginAs(user);
  });

  const form = (): ItemForm => ({
    title: `Consola retro ${uid()}`,
    description: "Funciona perfecto, con cables",
    wanted: "Juegos de mesa",
    category: "Videojuegos y consolas",
    stars: 4,
    country: "Argentina",
    city: "Rosario",
  });

  test("publica un objeto con foto, estrellas, país y ciudad y lo muestra en el detalle", async ({ page }) => {
    const create = new CreateListingPage(page);
    await create.goto();
    const data = form();
    await create.fill(data);
    await expect(page.getByText("Casi nuevo")).toBeVisible();
    await expect(page.getByRole("img", { name: "Vista previa de la foto" })).toBeVisible();
    await create.submit.click();

    await expect(page).toHaveURL(/\/catalogo\/[a-z0-9]+$/);
    await expect(page.getByRole("heading", { level: 1, name: data.title })).toBeVisible();
    await expect(page.getByText("Rosario, Argentina")).toBeVisible();
    await expect(page.getByText("4 de 5 estrellas")).toBeAttached();
    await expect(page.getByRole("img", { name: data.title })).toHaveJSProperty("complete", true);
  });

  test("no deja publicar sin foto", async ({ page }) => {
    const create = new CreateListingPage(page);
    await create.goto();
    await create.fill(form(), { withPhoto: false });
    await create.submit.click();
    await expect(create.fieldErrors).toHaveText(["Agrega una foto del artículo o servicio"]);
    await expect(create.error).toHaveText("Revisa los campos marcados en rojo");
    await expect(page).toHaveURL(/\/publicar$/);
  });

  test("marca los campos obligatorios y dice qué falta en cada uno", async ({ page }) => {
    const create = new CreateListingPage(page);
    await create.goto();
    await expect(page.getByTestId("required-legend")).toHaveText("Los campos marcados con * son obligatorios.");
    await create.submit.click();
    await expect(create.fieldErrors).toHaveText([
      "Escribe un título",
      "Cuéntanos qué buscas a cambio",
      "Elige una categoría",
      "Indica el estado del artículo con las estrellas",
      "Selecciona el país",
      "Escribe la ciudad (mínimo 2 letras)",
      "Agrega una foto del artículo o servicio",
    ]);
    await expect(page.getByLabel(/^Título/)).toBeFocused();
    await expect(page).toHaveURL(/\/publicar$/);
  });

  test("la descripción se puede dejar vacía", async ({ page }) => {
    const create = new CreateListingPage(page);
    await create.goto();
    const data = { ...form(), description: undefined };
    await create.fill(data);
    await create.submit.click();
    await expect(page).toHaveURL(/\/catalogo\/[a-z0-9]+$/);
    await expect(page.getByRole("heading", { level: 1, name: data.title })).toBeVisible();
    await expect(page.getByText("Sin descripción.")).toBeVisible();
  });

  test("el desplegable de país tiene los 21 países de habla hispana", async ({ page }) => {
    await new CreateListingPage(page).goto();
    const options = page.getByLabel("País").locator("option:not([disabled])");
    await expect(options).toHaveCount(21);
    await expect(options.filter({ hasText: "Guinea Ecuatorial" })).toHaveCount(1);
  });
});
