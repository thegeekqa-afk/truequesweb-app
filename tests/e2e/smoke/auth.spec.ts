import { newUserData } from "../../support/data";
import { expect, test } from "../../support/fixtures";
import { LoginPage, RegisterPage } from "../pages/AuthPages";

test.describe("Registro e inicio de sesión", { tag: "@smoke" }, () => {
  test("un visitante crea su cuenta y queda con sesión iniciada", async ({ page }) => {
    const data = newUserData("Nuevo");
    await new RegisterPage(page).goto();
    await new RegisterPage(page).register(data);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  });

  test("login vuelve a la página privada que se pidió", async ({ page, user }) => {
    await page.goto("/publicar");
    const login = new LoginPage(page);
    await expect(page).toHaveURL(/\/login$/);
    await login.login(user.user.email, user.password);
    await expect(page).toHaveURL(/\/publicar$/);
    await expect(page.getByRole("heading", { name: "Nueva publicación" })).toBeVisible();
  });

  test("credenciales incorrectas muestran un error", async ({ page, user }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(user.user.email, "contraseña-equivocada");
    await expect(page.getByText("Credenciales inválidas")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });
});
