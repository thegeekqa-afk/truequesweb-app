import type { Page } from "@playwright/test";
import { solidPng } from "../../support/files";
import { BasePage } from "./BasePage";

export type ItemForm = {
  title: string;
  description?: string;
  wanted: string;
  category: string;
  stars: 1 | 2 | 3 | 4 | 5;
  country: string;
  city: string;
};

export class CreateListingPage extends BasePage {
  readonly path = "/publicar";
  readonly submit;
  readonly error;
  readonly fieldErrors;

  constructor(page: Page) {
    super(page);
    this.submit = page.getByRole("button", { name: "Publicar", exact: true });
    // Resumen general del formulario (los mensajes por campo son role=alert).
    this.error = page.locator("form > p.text-red-400");
    this.fieldErrors = page.locator("form").getByRole("alert");
  }

  stars(n: number) {
    return this.page.getByRole("radio", { name: new RegExp(`^${n} estrellas?:`) });
  }

  async fill(form: ItemForm, { withPhoto = true } = {}) {
    await this.page.getByLabel("Título").fill(form.title);
    if (form.description) await this.page.getByLabel("Descripción").fill(form.description);
    await this.page.getByLabel("Qué busco a cambio").fill(form.wanted);
    await this.page.getByLabel("Categoría").selectOption({ label: form.category });
    await this.stars(form.stars).click();
    await this.page.getByLabel("País").selectOption(form.country);
    await this.page.getByLabel("Ciudad").fill(form.city);
    if (withPhoto) {
      await this.page.getByLabel(/^Foto/).setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: solidPng(32, 32) });
    }
  }
}
