import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer, { type Transporter } from "nodemailer";

export type MailMessage = { to: string; subject: string; text: string; html: string };
export type MailResult = { delivered: boolean; via: "smtp" | "outbox" | "none" };

let transporter: Transporter | null = null;

function smtpTransport() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    });
  }
  return transporter;
}

/**
 * Envía un correo.
 * - Con SMTP_HOST configurado: por SMTP (producción).
 * - Con MAIL_OUTBOX_DIR: lo guarda como JSON en esa carpeta (desarrollo y
 *   pruebas automáticas, que leen el enlace desde ahí).
 * - Sin ninguno: no se envía y queda un aviso en el log.
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  if (process.env.SMTP_HOST) {
    await smtpTransport().sendMail({
      from: process.env.MAIL_FROM ?? process.env.SMTP_USER,
      ...message,
    });
    return { delivered: true, via: "smtp" };
  }

  const outbox = process.env.MAIL_OUTBOX_DIR;
  if (outbox) {
    await mkdir(outbox, { recursive: true });
    const file = path.join(outbox, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`);
    await writeFile(file, JSON.stringify({ ...message, sentAt: new Date().toISOString() }, null, 2));
    return { delivered: true, via: "outbox" };
  }

  console.warn(`[mailer] SMTP_HOST no está configurado: no se envió "${message.subject}".`);
  return { delivered: false, via: "none" };
}
