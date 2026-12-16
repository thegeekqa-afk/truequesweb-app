import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError, jsonError } from "@/lib/http";
import { sendMail } from "@/lib/mailer";
import { createResetToken, publicAppUrl, resetEmail } from "@/lib/passwordReset";

const GENERIC_MESSAGE =
  "Si el correo está registrado, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam.";

/**
 * Pide un enlace de recuperación. Siempre responde lo mismo, exista o no la
 * cuenta, para no revelar qué correos están registrados.
 */
export async function POST(request: Request) {
  try {
    const { email } = (await request.json().catch(() => ({}))) as { email?: unknown };
    if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return jsonError("Escribe un correo válido");
    }

    const user = await prisma.user.findUnique({ where: { email: email.trim() } });
    if (user) {
      const token = await createResetToken(user.id);
      if (token) {
        const link = `${publicAppUrl(request)}/restablecer-contrasena?token=${encodeURIComponent(token)}`;
        await sendMail({ to: user.email, ...resetEmail(user.name, link) }).catch((err) =>
          console.error("[forgot-password] no se pudo enviar el correo", err)
        );
      }
    }

    return NextResponse.json({ ok: true, message: GENERIC_MESSAGE });
  } catch (err) {
    return handleRouteError(err);
  }
}
