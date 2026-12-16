import { expectStatus } from "../support/api-client";
import { expect, test } from "../support/fixtures";
import { mailsTo, waitForResetLink } from "../support/mailbox";

test.describe("Recuperar contraseña", () => {
  test("el enlace del correo permite crear una contraseña nueva (una sola vez)", async ({ api, user }) => {
    const ask = await api.post("/auth/forgot-password", { email: user.user.email });
    await expectStatus(ask, 200);

    const link = await waitForResetLink(user.user.email);
    expect(link.pathname).toBe("/restablecer-contrasena");
    const token = link.searchParams.get("token")!;

    await expectStatus(await api.post("/auth/reset-password", { token, password: "Nueva-clave-123" }), 200);

    expect((await api.post("/auth/login", { email: user.user.email, password: user.password })).status()).toBe(401);
    await expectStatus(await api.post("/auth/login", { email: user.user.email, password: "Nueva-clave-123" }), 200);

    // El mismo enlace no sirve dos veces.
    const reuse = await api.post("/auth/reset-password", { token, password: "Otra-clave-456" });
    expect(reuse.status()).toBe(400);
  });

  test("responde igual para un correo que no existe y no envía nada", async ({ api, user }) => {
    const known = await (await api.post("/auth/forgot-password", { email: user.user.email })).json();
    const email = `nadie+${Date.now()}@truequesweb.test`;
    const unknown = await (await api.post("/auth/forgot-password", { email })).json();
    expect(unknown).toEqual(known);
    expect(await mailsTo(email)).toHaveLength(0);
  });

  test("rechaza tokens inventados y contraseñas cortas", async ({ api }) => {
    const fake = "x".repeat(43);
    expect((await api.post("/auth/reset-password", { token: fake, password: "Nueva-clave-123" })).status()).toBe(400);
    expect((await api.post("/auth/reset-password", { token: fake, password: "corta" })).status()).toBe(400);
  });
});
