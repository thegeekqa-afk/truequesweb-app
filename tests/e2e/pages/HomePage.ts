import { expect, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class HomePage extends BasePage {
  readonly path = "/";
  readonly title;
  readonly featured;
  readonly counter;
  readonly featuredCards;

  constructor(page: Page) {
    super(page);
    this.title = this.heading(/segunda vida/);
    this.featured = page.getByRole("heading", { name: "Publicaciones destacadas" });
    this.counter = page.getByText(/publicaci(ón|ones) disponibles?/);
    this.featuredCards = page.locator("section").filter({ has: this.featured }).locator('a[href^="/catalogo/"]');
  }

  async titleFontSize() {
    return this.title.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  }

  /** Abre la portada y espera a que carguen las destacadas (cambian la altura de la página). */
  async gotoAndWaitForListings() {
    const listings = this.page.waitForResponse((r) => r.url().includes("/api/listings"));
    await this.goto();
    await listings;
    await expect(this.title).toBeVisible();
  }

  /**
   * Baja con la rueda del mouse (reintentando mientras la página aún se
   * acomoda) y devuelve cuánto se desplazó realmente.
   */
  async scrollDown(px = 600) {
    await expect(async () => {
      await this.page.mouse.wheel(0, px);
      expect(await this.page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    }).toPass({ timeout: 10_000 });
    return this.page.evaluate(() => window.scrollY);
  }

  /**
   * Tamaño esperado del título: se reduce linealmente hasta el 55% en los
   * primeros 320px de scroll (ver Home.tsx).
   */
  static expectedTitleScale(scrollY: number) {
    return 1 - 0.45 * (Math.min(scrollY, 320) / 320);
  }
}
