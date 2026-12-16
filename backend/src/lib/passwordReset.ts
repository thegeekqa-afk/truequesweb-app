import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export const RESET_TOKEN_TTL_MINUTES = 60;
/** Tiempo mínimo entre dos correos de recuperación para la misma cuenta. */
export const RESET_REQUEST_COOLDOWN_SECONDS = 60;

export function hashResetToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** URL pública del sitio para armar enlaces de correo (nunca desde el Host de la petición en producción). */
export function publicAppUrl(request: Request) {
  const configured = process.env.APP_URL ?? process.env.PUBLIC_BACKEND_URL;
  if (configured) return configured.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

/**
 * Crea un token nuevo para el usuario e invalida los anteriores sin usar.
 * Devuelve null si pidió otro hace menos de RESET_REQUEST_COOLDOWN_SECONDS.
 */
export async function createResetToken(userId: string, now = new Date()) {
  const recent = await prisma.passwordResetToken.findFirst({
    where: {
      userId,
      createdAt: { gt: new Date(now.getTime() - RESET_REQUEST_COOLDOWN_SECONDS * 1000) },
    },
  });
  if (recent) return null;

  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } }),
    prisma.passwordResetToken.create({
      data: {
        userId,
        tokenHash: hashResetToken(token),
        expiresAt: new Date(now.getTime() + RESET_TOKEN_TTL_MINUTES * 60 * 1000),
      },
    }),
  ]);
  return token;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function resetEmail(name: string, link: string) {
  const subject = "Restablece tu contraseña de Truequesweb";
  const text = [
    `Hola ${name},`,
    "",
    "Recibimos una solicitud para restablecer la contraseña de tu cuenta en Truequesweb.",
    "Por seguridad no guardamos tu contraseña, así que no podemos enviártela; puedes crear una nueva aquí:",
    link,
    "",
    `El enlace vence en ${RESET_TOKEN_TTL_MINUTES} minutos y solo se puede usar una vez.`,
    "Si no fuiste tú, ignora este correo: tu contraseña actual sigue funcionando.",
  ].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f2937;line-height:1.5">
<p>Hola ${escapeHtml(name)},</p>
<p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>Truequesweb</strong>.
Por seguridad no guardamos tu contraseña, así que no podemos enviártela; puedes crear una nueva:</p>
<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#5eead4;color:#0b1215;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:600">Crear una contraseña nueva</a></p>
<p style="font-size:13px;color:#6b7280">El enlace vence en ${RESET_TOKEN_TTL_MINUTES} minutos y solo se puede usar una vez.
Si no fuiste tú, ignora este correo: tu contraseña actual sigue funcionando.</p>
</div>`;
  return { subject, text, html };
}
