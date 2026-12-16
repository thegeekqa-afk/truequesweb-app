import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
import { MAIL_OUTBOX_DIR } from "./env";

export type OutboxMail = { to: string; subject: string; text: string; html: string; sentAt: string };

async function readOutbox(): Promise<OutboxMail[]> {
  const files = await readdir(MAIL_OUTBOX_DIR).catch(() => [] as string[]);
  const mails = await Promise.all(
    files.filter((f) => f.endsWith(".json")).map(async (f) => JSON.parse(await readFile(path.join(MAIL_OUTBOX_DIR, f), "utf8")))
  );
  return mails.sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}

/** Correos que recibió una dirección (el servidor local los escribe en MAIL_OUTBOX_DIR). */
export async function mailsTo(email: string) {
  return (await readOutbox()).filter((m) => m.to === email);
}

/** Espera el último correo de recuperación de esa dirección y devuelve el enlace. */
export async function waitForResetLink(email: string): Promise<URL> {
  let link: string | undefined;
  await expect
    .poll(
      async () => {
        const last = (await mailsTo(email)).at(-1);
        link = last?.text.match(/https?:\/\/\S+restablecer-contrasena\?token=[\w-]+/)?.[0];
        return link;
      },
      { message: `correo de recuperación para ${email} en ${MAIL_OUTBOX_DIR}`, timeout: 10_000 }
    )
    .toBeTruthy();
  return new URL(link!);
}
