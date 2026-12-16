import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { notify } from "@/lib/notifications";
import type { OfferKind } from "@prisma/client";

type Params = { params: Promise<{ id: string }> };

// El trueque híbrido (objeto + dinero) se retiró: solo directo o con puntos.
const VALID_KINDS: OfferKind[] = ["DIRECT", "POINTS"];

export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) return jsonError("Publicación no encontrada", 404);
    if (listing.ownerId === payload.userId) {
      return jsonError("No puedes proponer un trueque sobre tu propia publicación");
    }
    if (listing.status !== "ACTIVE") {
      return jsonError("Esta publicación ya no está disponible");
    }

    const body = await request.json();
    const { message, kind, counterListingId } = body as {
      message?: string;
      kind?: OfferKind;
      counterListingId?: string;
    };

    if (!message) return jsonError("Falta el campo message");
    if (kind === "HYBRID") return jsonError("El trueque híbrido ya no está disponible");
    if (kind !== undefined && !VALID_KINDS.includes(kind)) return jsonError("Tipo de propuesta inválido");
    const offerKind: OfferKind = kind ?? "DIRECT";

    if (offerKind === "POINTS" && !listing.allowPoints) {
      return jsonError("Esta publicación no acepta canje con puntos");
    }
    if (offerKind === "DIRECT" && !listing.allowDirectTrade) {
      return jsonError("Esta publicación no acepta trueque directo");
    }

    let resolvedPointsAmount: number | null = null;
    if (offerKind === "POINTS") {
      // Se paga el valor que fijó el dueño (el cliente no puede proponer menos).
      resolvedPointsAmount = listing.pointsValue;
      if (!resolvedPointsAmount || resolvedPointsAmount <= 0) {
        return jsonError("La publicación no tiene un valor en puntos válido");
      }
      const buyer = await prisma.user.findUnique({ where: { id: payload.userId }, select: { pointsBalance: true } });
      if (!buyer || buyer.pointsBalance < resolvedPointsAmount) {
        return jsonError(
          `No tienes puntos suficientes: necesitas ${resolvedPointsAmount} y tienes ${buyer?.pointsBalance ?? 0}`
        );
      }
    }

    let resolvedCounterListingId: string | null = null;
    let counterTitle: string | null = null;
    // En un canje con puntos no se entrega ninguna publicación a cambio.
    if (counterListingId && offerKind === "DIRECT") {
      const counter = await prisma.listing.findUnique({ where: { id: counterListingId } });
      if (!counter) return jsonError("counterListingId no existe", 404);
      if (counter.ownerId !== payload.userId) {
        return jsonError("La contraoferta debe ser una publicación tuya");
      }
      if (counter.status !== "ACTIVE") {
        return jsonError("Tu publicación ofrecida ya no está disponible");
      }
      resolvedCounterListingId = counter.id;
      counterTitle = counter.title;
    }

    const offer = await prisma.offer.create({
      data: {
        listingId: id,
        senderId: payload.userId,
        message,
        kind: offerKind,
        counterListingId: resolvedCounterListingId,
        pointsAmount: resolvedPointsAmount,
        moneyAmountCents: null,
      },
    });

    const sender = await prisma.user.findUnique({ where: { id: payload.userId }, select: { name: true } });
    const what =
      offerKind === "POINTS"
        ? `${resolvedPointsAmount} puntos`
        : counterTitle
          ? `"${counterTitle}"`
          : null;
    await notify(
      listing.ownerId,
      "OFFER_RECEIVED",
      `${sender?.name ?? "Alguien"} te propuso un trueque por "${listing.title}"${what ? `: ofrece ${what}` : ""}.`,
      "/perfil/recibidas"
    );

    return NextResponse.json(offer, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
