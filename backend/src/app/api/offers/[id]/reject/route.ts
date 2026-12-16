import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { notify } from "@/lib/notifications";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const offer = await prisma.offer.findUnique({ where: { id }, include: { listing: true } });
    if (!offer) return jsonError("Oferta no encontrada", 404);
    if (offer.listing.ownerId !== payload.userId) {
      return jsonError("Solo el dueño de la publicación puede rechazar esta oferta", 403);
    }
    if (offer.status !== "PENDING") {
      return jsonError("Esta oferta ya fue respondida", 409);
    }

    const updated = await prisma.offer.update({
      where: { id },
      data: { status: "REJECTED", respondedAt: new Date() },
    });

    await notify(
      offer.senderId,
      "OFFER_REJECTED",
      `Rechazaron tu propuesta por "${offer.listing.title}".`,
      "/perfil/enviadas"
    );

    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
