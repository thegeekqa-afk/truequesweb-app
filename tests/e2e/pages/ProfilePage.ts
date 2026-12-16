import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export type ProfileSection = "" | "publicaciones" | "recibidas" | "enviadas" | "puntos";

export class ProfilePage extends BasePage {
  path = "/perfil";
  readonly sidebar: Locator;
  readonly listingsCount: Locator;
  readonly myListings: Locator;
  readonly offers: Locator;

  constructor(page: Page) {
    super(page);
    this.sidebar = page.getByRole("navigation", { name: "Secciones del perfil" });
    this.listingsCount = page.getByTestId("profile-listings-count");
    this.myListings = page.getByTestId("my-listing");
    this.offers = page.getByTestId("offer-card");
  }

  async open(section: ProfileSection = "") {
    await this.page.goto(section ? `/perfil/${section}` : "/perfil");
  }

  sidebarLink(name: string | RegExp) {
    return this.sidebar.getByRole("link", { name });
  }

  async deleteListing(title: string) {
    await this.page.getByRole("button", { name: `Borrar ${title}` }).click();
    await this.page.getByRole("alertdialog").getByRole("button", { name: "Sí, borrar" }).click();
  }
}
