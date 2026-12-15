import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import type { ListingCondition, ListingStatus } from "@prisma/client";

const listingInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  category: true,
  city: true,
  owner: { select: { id: true, name: true } },
};

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  try {
    const { id } = await params;
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: listingInclude,
    });
    if (!listing) return jsonError("Publicación no encontrada", 404);
    return NextResponse.json(listing);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return jsonError("Publicación no encontrada", 404);
    if (existing.ownerId !== payload.userId) {
      return jsonError("No puedes editar una publicación que no es tuya", 403);
    }

    const body = await request.json();
    const {
      title,
      description,
      condition,
      wantedExchange,
      cityId,
      status,
      categoryId,
      pointsValue,
      allowDirectTrade,
      allowPoints,
      allowHybrid,
    } = body as {
      title?: string;
      description?: string;
      condition?: ListingCondition;
      wantedExchange?: string;
      cityId?: string;
      status?: ListingStatus;
      categoryId?: string;
      pointsValue?: number;
      allowDirectTrade?: boolean;
      allowPoints?: boolean;
      allowHybrid?: boolean;
    };

    const listing = await prisma.listing.update({
      where: { id },
      data: {
        title,
        description,
        condition,
        wantedExchange,
        cityId,
        status,
        categoryId,
        pointsValue,
        allowDirectTrade,
        allowPoints,
        allowHybrid,
      },
      include: listingInclude,
    });

    return NextResponse.json(listing);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    requireAuth(request);
    const { id } = await params;

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return jsonError("Publicación no encontrada", 404);

    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
