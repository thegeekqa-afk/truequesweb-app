import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import type { OfferKind } from "@prisma/client";

type Params = { params: Promise<{ id: string }> };

const VALID_KINDS: OfferKind[] = ["DIRECT", "POINTS", "HYBRID"];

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
    const { message, kind, counterListingId, pointsAmount, moneyAmountCents } = body as {
      message?: string;
      kind?: OfferKind;
      counterListingId?: string;
      pointsAmount?: number;
      moneyAmountCents?: number;
    };

    if (!message) return jsonError("Falta el campo message");
    const offerKind = kind && VALID_KINDS.includes(kind) ? kind : "DIRECT";

    if (offerKind === "POINTS" && !listing.allowPoints) {
      return jsonError("Esta publicación no acepta canje con puntos");
    }
    if (offerKind === "HYBRID" && !listing.allowHybrid) {
      return jsonError("Esta publicación no acepta trueque híbrido");
    }
    if (offerKind === "DIRECT" && !listing.allowDirectTrade) {
      return jsonError("Esta publicación no acepta trueque directo");
    }

    let resolvedPointsAmount: number | null = null;
    if (offerKind === "POINTS") {
      resolvedPointsAmount = pointsAmount && pointsAmount > 0 ? pointsAmount : listing.pointsValue;
      if (!resolvedPointsAmount || resolvedPointsAmount <= 0) {
        return jsonError("La publicación no tiene un valor en puntos válido");
      }
    }

    let resolvedCounterListingId: string | null = null;
    if (counterListingId) {
      const counter = await prisma.listing.findUnique({ where: { id: counterListingId } });
      if (!counter) return jsonError("counterListingId no existe", 404);
      if (counter.ownerId !== payload.userId) {
        return jsonError("La contraoferta debe ser una publicación tuya");
      }
      if (counter.status !== "ACTIVE") {
        return jsonError("Tu publicación ofrecida ya no está disponible");
      }
      resolvedCounterListingId = counter.id;
    }

    if (offerKind === "HYBRID" && !resolvedCounterListingId) {
      return jsonError("El trueque híbrido requiere que ofrezcas una publicación tuya");
    }

    const offer = await prisma.offer.create({
      data: {
        listingId: id,
        senderId: payload.userId,
        message,
        kind: offerKind,
        counterListingId: resolvedCounterListingId,
        pointsAmount: resolvedPointsAmount,
        moneyAmountCents: offerKind === "HYBRID" ? moneyAmountCents ?? 0 : null,
      },
    });

    return NextResponse.json(offer, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
