import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) return jsonError("No encontrada", 404);
    if (notification.userId !== payload.userId) {
      return jsonError("No es tu notificación", 403);
    }

    const updated = await prisma.notification.update({ where: { id }, data: { read: true } });
    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
