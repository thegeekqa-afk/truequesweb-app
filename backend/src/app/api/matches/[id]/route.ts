import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { matchInclude, matchView } from "@/lib/matching";

type Params = { params: Promise<{ id: string }> };

// Detalle de un match (para la cabecera del chat): con quién y por qué artículos.
export async function GET(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const match = await prisma.match.findUnique({ where: { id }, include: matchInclude });
    if (!match || (match.userAId !== payload.userId && match.userBId !== payload.userId)) {
      return jsonError("Match no encontrado", 404);
    }

    const view = matchView(match, payload.userId);
    const otherUser = await prisma.user.findUnique({
      where: { id: view.otherUserId },
      select: { id: true, name: true },
    });

    return NextResponse.json({
      id: view.id,
      createdAt: view.createdAt,
      tradedAt: view.tradedAt,
      tradePoints: view.tradePoints,
      otherUser: otherUser ?? { id: view.otherUserId, name: "Usuario" },
      myListing: view.myListing,
      theirListing: view.theirListing,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
