import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

// Libera el pago en custodia SIMULADO de un trueque híbrido ya aceptado.
// Un escrow real exigiría confirmación de ambas partes (o un webhook del
// proveedor de pagos) antes de liberar los fondos; aquí, por tratarse de
// una simulación local, cualquiera de las dos partes puede liberarlo.
export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const offer = await prisma.offer.findUnique({ where: { id }, include: { listing: true } });
    if (!offer) return jsonError("Oferta no encontrada", 404);

    const isParticipant =
      payload.userId === offer.senderId || payload.userId === offer.listing.ownerId;
    if (!isParticipant) {
      return jsonError("No eres parte de este trueque", 403);
    }
    if (offer.kind !== "HYBRID") {
      return jsonError("Esta oferta no es un trueque híbrido");
    }
    if (offer.status !== "ACCEPTED" || offer.escrowStatus !== "HELD") {
      return jsonError("El pago no está retenido en este momento", 409);
    }

    const updated = await prisma.offer.update({
      where: { id },
      data: { escrowStatus: "RELEASED" },
    });

    return NextResponse.json(updated);
  } catch (err) {
    return handleRouteError(err);
  }
}
