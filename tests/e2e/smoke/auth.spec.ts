import { newUserData } from "../../support/data";
import { expect, test } from "../../support/fixtures";
import { waitForResetLink } from "../../support/mailbox";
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

test.describe("Recuperar contraseña", { tag: "@smoke" }, () => {
  test("desde el login se pide el correo y con su enlace se crea una contraseña nueva", async ({ page, user }) => {
    const login = new LoginPage(page);
    await login.goto();
    await page.getByRole("link", { name: "¿Olvidaste tu contraseña?" }).click();
    await expect(page).toHaveURL(/\/recuperar-contrasena$/);

    await page.getByLabel("Email").fill(user.user.email);
    await page.getByRole("button", { name: "Enviar enlace" }).click();
    await expect(page.getByRole("status")).toContainText("te enviamos un enlace");

    const link = await waitForResetLink(user.user.email);
    await page.goto(link.pathname + link.search);
    await page.getByLabel("Contraseña nueva").fill("Nueva-clave-123");
    await page.getByLabel("Repite la contraseña").fill("Nueva-clave-123");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page.getByRole("status")).toContainText("Tu contraseña se cambió correctamente");

    await page.getByRole("status").getByRole("button", { name: "Iniciar sesión" }).click();
    await login.login(user.user.email, "Nueva-clave-123");
    await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
  });

  test("el perfil permite enviarse el correo de recuperación", async ({ page, user, loginAs }) => {
    await loginAs(user);
    await page.goto("/perfil");
    await page.getByRole("button", { name: "Enviarme el correo" }).click();
    await expect(page.getByRole("status")).toContainText("te enviamos un enlace");
    await waitForResetLink(user.user.email);
  });
});
