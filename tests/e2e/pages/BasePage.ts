import { expect, type Locator, type Page } from "@playwright/test";

/** Elementos comunes a todas las páginas: navegación y pie. */
export abstract class BasePage {
  readonly nav: Locator;
  readonly footer: Locator;

  constructor(protected readonly page: Page) {
    this.nav = page.getByRole("navigation").first();
    this.footer = page.locator("footer");
  }

  abstract readonly path: string;

  async goto() {
    await this.page.goto(this.path);
  }

  heading(name: string | RegExp) {
    return this.page.getByRole("heading", { level: 1, name });
  }

  async expectFooter() {
    await expect(this.footer).toContainText("geekqa.net");
    await expect(this.footer).toContainText("Sitio de prácticas para cursos de Udemy");
  }
}
