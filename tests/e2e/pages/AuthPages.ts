import type { Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class LoginPage extends BasePage {
  readonly path = "/login";
  readonly email;
  readonly password;
  readonly submit;

  constructor(page: Page) {
    super(page);
    this.email = page.getByLabel("Email");
    this.password = page.getByLabel("Contraseña");
    this.submit = page.getByRole("button", { name: "Entrar" });
  }

  async login(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}

export class RegisterPage extends BasePage {
  readonly path = "/registro";

  constructor(page: Page) {
    super(page);
  }

  async register({ name, email, password }: { name: string; email: string; password: string }) {
    await this.page.getByLabel("Nombre").fill(name);
    await this.page.getByLabel("Email").fill(email);
    await this.page.getByLabel("Contraseña").fill(password);
    await this.page.getByRole("button", { name: "Crear cuenta" }).click();
  }
}
