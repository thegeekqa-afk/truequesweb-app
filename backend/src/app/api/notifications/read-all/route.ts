import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const payload = requireAuth(request);
    // Con { link } marca solo las de ese destino (p. ej. al abrir un chat).
    const { link } = (await request.json().catch(() => ({}))) as { link?: unknown };
    await prisma.notification.updateMany({
      where: { userId: payload.userId, read: false, ...(typeof link === "string" ? { link } : {}) },
      data: { read: true },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
