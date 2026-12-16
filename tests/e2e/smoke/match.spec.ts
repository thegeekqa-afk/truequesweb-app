import { expect, test } from "../../support/fixtures";

test.describe("Match", { tag: "@smoke" }, () => {
  test("al dar like recíproco se celebra el match y el chat muestra los artículos", async ({ page, api, loginAs }) => {
    const ana = await api.register("Ana");
    const beto = await api.register("Beto");
    const bici = await api.createListing(ana, { title: "Bicicleta UI" });
    const camara = await api.createListing(beto, { title: "Cámara UI" });
    await api.like(beto, bici.id); // Beto ya mostró interés en lo de Ana.

    await loginAs(ana);
    await page.goto(`/catalogo/${camara.id}`);
    await page.getByRole("button", { name: "Me gusta" }).click();

    const dialog = page.getByRole("dialog", { name: "¡Es un match!" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Cámara UI");
    await expect(dialog).toContainText("Bicicleta UI");

    await dialog.getByRole("link", { name: /Ir al chat/ }).click();
    await expect(page.getByRole("heading", { name: new RegExp(`Chat con ${beto.user.name}`) })).toBeVisible();
    await expect(page.getByText("Hicieron match por estos artículos")).toBeVisible();

    await page.getByPlaceholder("Escribe un mensaje...").fill("¡Hola! ¿Cambiamos?");
    await page.keyboard.press("Enter");
    await expect(page.getByText("¡Hola! ¿Cambiamos?")).toBeVisible();

    await page.goto("/matches");
    await expect(page.getByText("Cámara UI ↔ Bicicleta UI")).toBeVisible();
  });
});
