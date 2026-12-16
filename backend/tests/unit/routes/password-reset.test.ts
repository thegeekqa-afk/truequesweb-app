import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { jsonRequest } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));
const sendMail = vi.fn();
vi.mock("@/lib/mailer", () => ({ sendMail }));

const { POST: forgot } = await import("@/app/api/auth/forgot-password/route");
const { POST: reset } = await import("@/app/api/auth/reset-password/route");
const { hashResetToken } = await import("@/lib/passwordReset");
const { verifyPassword } = await import("@/lib/auth");

const user = { id: "u1", name: "Ana <script>", email: "ana@example.test" };
const ask = (email: unknown) => forgot(jsonRequest("/api/auth/forgot-password", { email }, { auth: false }));
const change = (token: unknown, password: unknown) =>
  reset(jsonRequest("/api/auth/reset-password", { token, password }, { auth: false }));

describe("POST /api/auth/forgot-password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("APP_URL", "https://sitio.test/");
    prismaMock.user.findUnique.mockResolvedValue(user);
    prismaMock.passwordResetToken.findFirst.mockResolvedValue(null);
    sendMail.mockResolvedValue({ delivered: true, via: "outbox" });
  });

  it("envía un enlace de un solo uso y guarda solo el hash del token", async () => {
    const res = await ask("ana@example.test");
    expect(res.status).toBe(200);

    expect(sendMail).toHaveBeenCalledTimes(1);
    const mail = sendMail.mock.calls[0][0];
    expect(mail.to).toBe("ana@example.test");
    const token = /token=([\w-]+)/.exec(mail.text)![1];
    expect(mail.text).toContain(`https://sitio.test/restablecer-contrasena?token=${token}`);
    expect(mail.html).not.toContain("<script>");

    const saved = prismaMock.passwordResetToken.create.mock.calls[0][0].data;
    expect(saved.tokenHash).toBe(hashResetToken(token));
    expect(saved.tokenHash).not.toBe(token);
    expect(saved.expiresAt.getTime() - Date.now()).toBeGreaterThan(55 * 60 * 1000);
    // Los enlaces anteriores sin usar quedan invalidados.
    expect(prismaMock.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "u1", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
  });

  it("responde igual si el correo no existe (no revela cuentas)", async () => {
    const known = await (await ask("ana@example.test")).json();
    prismaMock.user.findUnique.mockResolvedValue(null);
    sendMail.mockClear();
    const unknown = await (await ask("nadie@example.test")).json();
    expect(unknown).toEqual(known);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("no reenvía si pidió otro hace menos de un minuto", async () => {
    prismaMock.passwordResetToken.findFirst.mockResolvedValue({ id: "reciente" });
    expect((await ask("ana@example.test")).status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
    expect(prismaMock.passwordResetToken.create).not.toHaveBeenCalled();
  });

  it("si el correo falla, igual responde 200", async () => {
    sendMail.mockRejectedValue(new Error("SMTP caído"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await ask("ana@example.test")).status).toBe(200);
  });

  it.each([undefined, "", "no-es-correo", 42])("400 con email inválido (%j)", async (email) => {
    expect((await ask(email)).status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  const token = "t".repeat(43);
  const valid = { id: "r1", userId: "u1", usedAt: null, expiresAt: new Date(Date.now() + 60_000) };

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.passwordResetToken.findUnique.mockResolvedValue(valid);
  });

  it("cambia la contraseña y marca el enlace como usado", async () => {
    const res = await change(token, "nueva-clave-segura");
    expect(res.status).toBe(200);
    expect(prismaMock.passwordResetToken.findUnique).toHaveBeenCalledWith({
      where: { tokenHash: hashResetToken(token) },
    });
    const { data } = prismaMock.user.update.mock.calls[0][0];
    expect(await verifyPassword("nueva-clave-segura", data.passwordHash)).toBe(true);
    expect(prismaMock.passwordResetToken.updateMany).toHaveBeenCalledWith({
      where: { userId: "u1", usedAt: null },
      data: { usedAt: expect.any(Date) },
    });
  });

  it.each([
    ["no existe", null],
    ["ya usado", { ...valid, usedAt: new Date() }],
    ["vencido", { ...valid, expiresAt: new Date(Date.now() - 1000) }],
  ])("rechaza un enlace %s", async (_name, record) => {
    prismaMock.passwordResetToken.findUnique.mockResolvedValue(record);
    const res = await change(token, "nueva-clave-segura");
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/no es válido o ya venció/);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it("exige al menos 8 caracteres", async () => {
    expect((await change(token, "corta")).status).toBe(400);
  });

  it("rechaza un token con formato inválido sin consultar la base", async () => {
    expect((await change("abc", "nueva-clave-segura")).status).toBe(400);
    expect(prismaMock.passwordResetToken.findUnique).not.toHaveBeenCalled();
  });
});
