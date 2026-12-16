import { newUserData } from "../support/data";
import { expect, test } from "../support/fixtures";

test.describe("Autenticación", () => {
  test("registro devuelve token y usuario sin datos sensibles", async ({ api }) => {
    const data = newUserData();
    const res = await api.post("/auth/register", data);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.token).toEqual(expect.any(String));
    expect(body.user).toMatchObject({ name: data.name, email: data.email, pointsBalance: expect.any(Number) });
    expect(body.user).not.toHaveProperty("passwordHash");
  });

  test("no permite registrar dos veces el mismo email", async ({ api, user }) => {
    const res = await api.post("/auth/register", { name: "Otro", email: user.user.email, password: "otra-clave-123" });
    expect(res.status()).toBe(409);
  });

  test("valida campos y longitud mínima de contraseña", async ({ api }) => {
    const data = newUserData();
    expect((await api.post("/auth/register", { email: data.email })).status()).toBe(400);
    expect((await api.post("/auth/register", { ...data, password: "corta" })).status()).toBe(400);
  });

  test("login con credenciales correctas y /auth/me devuelve el perfil", async ({ api, user }) => {
    const login = await api.post("/auth/login", { email: user.user.email, password: user.password });
    expect(login.status()).toBe(200);
    const session = await login.json();
    const me = await api.get("/auth/me", session);
    expect(me.status()).toBe(200);
    expect(await me.json()).toMatchObject({ id: user.user.id, email: user.user.email });
  });

  test("login con contraseña incorrecta devuelve 401 sin revelar si el email existe", async ({ api, user }) => {
    const wrongPass = await api.post("/auth/login", { email: user.user.email, password: "incorrecta-123" });
    const noUser = await api.post("/auth/login", { email: "nadie@truequesweb.test", password: "incorrecta-123" });
    expect(wrongPass.status()).toBe(401);
    expect(noUser.status()).toBe(401);
    expect(await wrongPass.json()).toEqual(await noUser.json());
  });

  test("un token manipulado es rechazado", async ({ api, user }) => {
    const res = await api.get("/auth/me", { ...user, token: user.token.slice(0, -3) + "abc" });
    expect(res.status()).toBe(401);
  });
});
