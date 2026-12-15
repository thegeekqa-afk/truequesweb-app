import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { creditPoints, debitPoints, InsufficientPointsError } from "@/lib/points";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const offer = await prisma.offer.findUnique({ where: { id }, include: { listing: true } });
    if (!offer) return jsonError("Oferta no encontrada", 404);
    if (offer.listing.ownerId !== payload.userId) {
      return jsonError("Solo el dueño de la publicación puede aceptar esta oferta", 403);
    }
    if (offer.status !== "PENDING") {
      return jsonError("Esta oferta ya fue respondida", 409);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (offer.kind === "POINTS") {
        const amount = offer.pointsAmount ?? 0;
        await debitPoints(tx, offer.senderId, amount, `Canje: ${offer.listing.title}`, offer.id);
        await creditPoints(tx, offer.listing.ownerId, amount, `Entrega: ${offer.listing.title}`, offer.id);
      }

      if (offer.counterListingId) {
        await tx.listing.update({
          where: { id: offer.counterListingId },
          data: { status: "TRADED" },
        });
      }

      await tx.listing.update({ where: { id: offer.listingId }, data: { status: "TRADED" } });

      const accepted = await tx.offer.update({
        where: { id: offer.id },
        data: {
          status: "ACCEPTED",
          respondedAt: new Date(),
          escrowStatus: offer.kind === "HYBRID" ? "HELD" : "NONE",
        },
      });

      await tx.offer.updateMany({
        where: { listingId: offer.listingId, status: "PENDING", id: { not: offer.id } },
        data: { status: "REJECTED", respondedAt: new Date() },
      });

      return accepted;
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof InsufficientPointsError) {
      return jsonError("El remitente ya no tiene puntos suficientes", 409);
    }
    return handleRouteError(err);
  }
}
