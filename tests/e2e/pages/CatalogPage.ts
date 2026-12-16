import type { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class CatalogPage extends BasePage {
  readonly path = "/catalogo";
  readonly search;
  readonly category;
  readonly cards;

  constructor(page: Page) {
    super(page);
    this.search = page.getByPlaceholder("Buscar publicaciones...");
    this.category = page.getByRole("combobox", { name: "Categoría" });
    this.cards = page.locator('a[href^="/catalogo/"]');
  }

  card(title: string) {
    return this.cards.filter({ hasText: title });
  }
}
