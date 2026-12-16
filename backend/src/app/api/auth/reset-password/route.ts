import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";
import { hashResetToken } from "@/lib/passwordReset";

const INVALID_LINK = "El enlace no es válido o ya venció. Pide uno nuevo.";

export async function POST(request: Request) {
  try {
    const { token, password } = (await request.json().catch(() => ({}))) as {
      token?: unknown;
      password?: unknown;
    };
    if (typeof token !== "string" || token.length < 20) return jsonError(INVALID_LINK);
    if (typeof password !== "string" || password.length < 8) {
      return jsonError("La contraseña debe tener al menos 8 caracteres");
    }

    const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash: hashResetToken(token) } });
    const now = new Date();
    if (!record || record.usedAt || record.expiresAt <= now) return jsonError(INVALID_LINK);

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.updateMany({
        where: { userId: record.userId, usedAt: null },
        data: { usedAt: now },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
