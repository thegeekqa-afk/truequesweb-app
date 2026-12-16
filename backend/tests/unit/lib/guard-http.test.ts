import { describe, expect, it, vi } from "vitest";
import { signToken } from "@/lib/auth";
import { AuthError, requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

const withAuth = (token?: string) =>
  new Request("http://test.local", { headers: token ? { authorization: `Bearer ${token}` } : {} });

describe("requireAuth", () => {
  it("devuelve el payload con un token válido", () => {
    const token = signToken({ userId: "u1", email: "a@b.test" });
    expect(requireAuth(withAuth(token))).toMatchObject({ userId: "u1" });
  });

  it("lanza AuthError sin token", () => {
    expect(() => requireAuth(withAuth())).toThrow(AuthError);
  });

  it("lanza AuthError con un token inválido", () => {
    expect(() => requireAuth(withAuth("no-es-un-jwt"))).toThrow(AuthError);
  });
});

describe("respuestas de error HTTP", () => {
  it("jsonError usa 400 por defecto", async () => {
    const res = jsonError("Falta el título");
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: "Falta el título" });
  });

  it("handleRouteError convierte AuthError en 401", async () => {
    const res = handleRouteError(new AuthError("No autenticado"));
    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: "No autenticado" });
  });

  it("handleRouteError oculta errores inesperados detrás de un 500 genérico", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = handleRouteError(new Error("detalle interno de la base de datos"));
    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({ error: "Error interno del servidor" });
  });
});
