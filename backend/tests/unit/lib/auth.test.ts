import { afterEach, describe, expect, it } from "vitest";
import { getBearerToken, hashPassword, signToken, verifyPassword, verifyToken } from "@/lib/auth";

const payload = { userId: "u1", email: "ana@example.test" };

describe("auth: contraseñas", () => {
  it("hashea y verifica la contraseña correcta", async () => {
    const hash = await hashPassword("secreto-123");
    expect(hash).not.toBe("secreto-123");
    await expect(verifyPassword("secreto-123", hash)).resolves.toBe(true);
  });

  it("rechaza una contraseña incorrecta", async () => {
    const hash = await hashPassword("secreto-123");
    await expect(verifyPassword("otra", hash)).resolves.toBe(false);
  });
});

describe("auth: tokens JWT", () => {
  const original = process.env.JWT_SECRET;
  afterEach(() => {
    process.env.JWT_SECRET = original;
  });

  it("firma y verifica un token con el mismo secreto", () => {
    const token = signToken(payload);
    expect(verifyToken(token)).toMatchObject(payload);
  });

  it("devuelve null para un token manipulado", () => {
    const token = signToken(payload);
    expect(verifyToken(token.slice(0, -2) + "xx")).toBeNull();
  });

  it("devuelve null si el token se firmó con otro secreto", () => {
    const token = signToken(payload);
    process.env.JWT_SECRET = "otro-secreto";
    expect(verifyToken(token)).toBeNull();
  });

  it("falla al firmar si falta JWT_SECRET", () => {
    delete process.env.JWT_SECRET;
    expect(() => signToken(payload)).toThrow(/JWT_SECRET/);
  });
});

describe("getBearerToken", () => {
  const req = (authorization?: string) =>
    new Request("http://test.local", { headers: authorization ? { authorization } : {} });

  it("extrae el token del header Authorization", () => {
    expect(getBearerToken(req("Bearer abc.def"))).toBe("abc.def");
  });

  it.each([undefined, "Basic abc", "bearer abc", ""])("devuelve null para %j", (header) => {
    expect(getBearerToken(req(header))).toBeNull();
  });
});
