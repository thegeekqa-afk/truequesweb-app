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

  /** Baja hasta el final (o hasta 600px) y devuelve cuánto se desplazó realmente. */
  async scrollDown(px = 600) {
    await this.page.mouse.wheel(0, px);
    await expect.poll(() => this.page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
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
