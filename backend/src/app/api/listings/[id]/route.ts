import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import type { ListingCondition, ListingStatus } from "@prisma/client";
import {
  VALID_CONDITIONS,
  isValidCountry,
  normalizeCityName,
  resolveKnownCityId,
} from "@/lib/listingInput";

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
      country,
      cityName,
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
      country?: string;
      cityName?: string;
      status?: ListingStatus;
      categoryId?: string;
      pointsValue?: number;
      allowDirectTrade?: boolean;
      allowPoints?: boolean;
      allowHybrid?: boolean;
    };

    if (condition !== undefined && !VALID_CONDITIONS.includes(condition)) {
      return jsonError("Estado inválido");
    }

    // País y ciudad se cambian juntos; se vuelve a enlazar con una ciudad conocida.
    let location: { country: string; cityName: string; cityId: string | null } | undefined;
    if (country !== undefined || cityName !== undefined) {
      const nextCountry = country ?? existing.country;
      const nextCity = normalizeCityName(cityName ?? existing.cityName);
      if (!isValidCountry(nextCountry)) return jsonError("Selecciona un país de la lista");
      if (!nextCity) return jsonError("Escribe la ciudad (entre 2 y 80 caracteres)");
      location = {
        country: nextCountry,
        cityName: nextCity,
        cityId: await resolveKnownCityId(nextCountry, nextCity),
      };
    }

    const listing = await prisma.listing.update({
      where: { id },
      data: {
        title,
        description,
        condition,
        wantedExchange,
        ...location,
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
    const payload = requireAuth(request);
    const { id } = await params;

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return jsonError("Publicación no encontrada", 404);
    if (existing.ownerId !== payload.userId) {
      return jsonError("No puedes borrar una publicación que no es tuya", 403);
    }

    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
