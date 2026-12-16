import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sendMail } from "@/lib/mailer";

const message = { to: "ana@example.test", subject: "Hola", text: "texto", html: "<p>texto</p>" };

describe("sendMail", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("en desarrollo guarda el correo como JSON en MAIL_OUTBOX_DIR", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "outbox-"));
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("MAIL_OUTBOX_DIR", dir);
    try {
      expect(await sendMail(message)).toEqual({ delivered: true, via: "outbox" });
      const [file] = await readdir(dir);
      expect(JSON.parse(await readFile(path.join(dir, file), "utf8"))).toMatchObject(message);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("sin SMTP ni carpeta no envía y lo deja en el log", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("MAIL_OUTBOX_DIR", "");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await sendMail(message)).toEqual({ delivered: false, via: "none" });
    expect(warn).toHaveBeenCalled();
  });
});
