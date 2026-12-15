import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { city: true },
    });
    if (!user) return jsonError("Usuario no encontrado", 404);

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      city: user.city,
      avatarUrl: user.avatarUrl,
      pointsBalance: user.pointsBalance,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
