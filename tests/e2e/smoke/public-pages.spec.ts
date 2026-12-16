import { expect, test } from "../../support/fixtures";
import { CatalogPage } from "../pages/CatalogPage";
import { HomePage } from "../pages/HomePage";

test.describe("Páginas públicas", { tag: ["@smoke", "@readonly"] }, () => {
  test("home: hero, destacados y footer", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.title).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver catálogo" })).toBeVisible();
    await expect(home.featured).toBeVisible();
    await home.expectFooter();
  });

  test("home: contador de publicaciones y las 20 más recientes con fecha", async ({ page }) => {
    const home = new HomePage(page);
    // Se usa la misma respuesta que recibe la página: otras pruebas pueden
    // estar creando publicaciones en paralelo.
    const response = page.waitForResponse((r) => r.url().includes("/api/listings?page=1&pageSize=20"));
    await home.goto();
    const { total } = await (await response).json();

    await expect(home.counter).toBeVisible();
    await expect(home.counter).toContainText(new Intl.NumberFormat("es-ES").format(total));
    await expect(home.featuredCards).toHaveCount(Math.min(20, total));
    if (total > 0) {
      await expect(home.featuredCards.first().locator("time")).toHaveText(/\d{1,2} \w{3} \d{4}, \d{2}:\d{2}/);
    }
  });

  test("home: con más de 20 publicaciones aparece el paginador", async ({ page }) => {
    const home = new HomePage(page);
    const response = page.waitForResponse((r) => r.url().includes("/api/listings?page=1&pageSize=20"));
    await home.goto();
    const { total } = await (await response).json();
    test.skip(total <= 20, "Hacen falta más de 20 publicaciones para paginar");

    const pager = page.getByRole("navigation", { name: "Paginación de publicaciones" });
    await expect(pager).toContainText(`Página 1 de ${Math.ceil(total / 20)}`);
    await expect(pager.getByRole("button", { name: "Página 1", exact: true })).toHaveAttribute("aria-current", "page");
    const second = page.waitForResponse((r) => r.url().includes("/api/listings?page=2&pageSize=20"));
    await pager.getByRole("button", { name: "Página 2", exact: true }).click();
    await second;
    await expect(pager.getByRole("button", { name: "Página 2", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(home.featuredCards.first()).toBeVisible();
  });

  test("home: las destacadas se ven sin hacer scroll", async ({ page }) => {
    const home = new HomePage(page);
    await home.goto();
    const box = await home.featured.boundingBox();
    expect(box?.y).toBeLessThan(page.viewportSize()!.height);
  });

  test.describe("con ventana baja (siempre hay margen de scroll, aun sin publicaciones)", () => {
    test.use({ viewport: { width: 1280, height: 420 } });

    test("home: el título se reduce al hacer scroll", async ({ page }) => {
      const home = new HomePage(page);
      await home.gotoAndWaitForListings();
      const before = await home.titleFontSize();
      const scrolled = await home.scrollDown();
      const expected = before * HomePage.expectedTitleScale(scrolled);
      await expect.poll(() => home.titleFontSize()).toBeCloseTo(expected, 0);
      expect(expected).toBeLessThan(before * 0.85);
    });
  });

  test("catálogo: filtros y tarjetas con dueño, estado y bandera", async ({ page }) => {
    const catalog = new CatalogPage(page);
    await catalog.goto();
    await expect(catalog.heading("Catálogo")).toBeVisible();
    await expect(catalog.search).toBeVisible();
    await expect(catalog.category.locator("option")).not.toHaveCount(1);

    const first = catalog.cards.first();
    if (await first.isVisible()) {
      await expect(first.locator("svg[aria-label]").first()).toBeVisible(); // bandera
      await expect(first.getByText(/de 5 estrellas|Servicio/)).toBeAttached();
    }
  });

  test("catálogo: filtrar por categoría actualiza la URL de la API", async ({ page }) => {
    const catalog = new CatalogPage(page);
    await catalog.goto();
    const request = page.waitForRequest((r) => r.url().includes("/api/listings") && r.url().includes("category=mascotas"));
    await catalog.category.selectOption("mascotas");
    await request;
  });

  test("cómo funciona: explica el flujo completo", async ({ page }) => {
    await page.goto("/como-funciona");
    await expect(page.getByRole("heading", { level: 1, name: /Cómo funciona/ })).toBeVisible();
    for (const step of ["Publica", "Explora", "Descubrir", "Match", "Chatea", "acepta trueques"]) {
      await expect(page.getByRole("heading", { level: 2, name: new RegExp(step) })).toBeVisible();
    }
  });

  test("rutas privadas redirigen al login", async ({ page }) => {
    for (const path of ["/publicar", "/descubrir", "/matches"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    }
  });

  test("ninguna página pública genera errores en consola", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    for (const path of ["/", "/catalogo", "/como-funciona", "/login", "/registro"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
    }
    expect(errors).toEqual([]);
  });
});
