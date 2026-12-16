import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import type { ListingCondition, ListingStatus } from "@prisma/client";
import {
  MAX_IMAGES,
  VALID_CONDITIONS,
  isValidCountry,
  isValidUploadUrl,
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

const EDITABLE_STATUSES: ListingStatus[] = ["ACTIVE", "INACTIVE"];

function blank(value: unknown) {
  return typeof value !== "string" || value.trim().length === 0;
}

/**
 * Edita una publicación propia. Todos los campos son opcionales; los que se
 * envían se validan con las mismas reglas que al crear.
 */
export async function PUT(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const existing = await prisma.listing.findUnique({ where: { id } });
    if (!existing) return jsonError("Publicación no encontrada", 404);
    if (existing.ownerId !== payload.userId) {
      return jsonError("No puedes editar una publicación que no es tuya", 403);
    }
    if (existing.status === "TRADED") {
      return jsonError("Esta publicación ya se intercambió y no se puede editar", 409);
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
      durationMinutes,
      pointsValue,
      allowDirectTrade,
      allowPoints,
      imageUrls,
    } = body as {
      title?: string;
      description?: string;
      condition?: ListingCondition;
      wantedExchange?: string;
      country?: string;
      cityName?: string;
      status?: ListingStatus;
      categoryId?: string;
      durationMinutes?: number;
      pointsValue?: number | null;
      allowDirectTrade?: boolean;
      allowPoints?: boolean;
      imageUrls?: string[];
    };

    if (title !== undefined && blank(title)) return jsonError("El título no puede quedar vacío");
    if (description !== undefined && blank(description)) return jsonError("La descripción no puede quedar vacía");
    if (wantedExchange !== undefined && blank(wantedExchange)) {
      return jsonError("Indica qué buscas a cambio");
    }
    if (condition !== undefined && !VALID_CONDITIONS.includes(condition)) {
      return jsonError("Estado inválido");
    }
    if (status !== undefined && !EDITABLE_STATUSES.includes(status)) {
      return jsonError("Solo puedes activar o pausar la publicación");
    }
    if (durationMinutes !== undefined && (existing.listingType !== "SERVICE" || !(durationMinutes > 0))) {
      return jsonError("La duración solo aplica a servicios y debe ser mayor a 0");
    }
    if (
      imageUrls !== undefined &&
      (!Array.isArray(imageUrls) || imageUrls.length !== MAX_IMAGES || !imageUrls.every(isValidUploadUrl))
    ) {
      return jsonError("Cada publicación necesita exactamente una foto");
    }
    const nextAllowPoints = allowPoints ?? existing.allowPoints;
    const nextPointsValue = pointsValue === undefined ? existing.pointsValue : pointsValue;
    if (nextAllowPoints && (!nextPointsValue || nextPointsValue <= 0)) {
      return jsonError("Si habilitas el canje con puntos, pointsValue debe ser mayor a 0");
    }
    if (categoryId !== undefined) {
      const category = await prisma.category.findUnique({ where: { id: categoryId } });
      if (!category) return jsonError("categoryId no existe", 404);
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

    const listing = await prisma.$transaction(async (tx) => {
      if (imageUrls) {
        await tx.listingImage.deleteMany({ where: { listingId: id } });
        await tx.listingImage.createMany({
          data: imageUrls.map((url, i) => ({ url, sortOrder: i, listingId: id })),
        });
      }
      return tx.listing.update({
        where: { id },
        data: {
          title: title?.trim(),
          description: description?.trim(),
          condition: existing.listingType === "SERVICE" ? undefined : condition,
          wantedExchange: wantedExchange?.trim(),
          ...location,
          status,
          categoryId,
          durationMinutes,
          pointsValue: nextPointsValue,
          allowDirectTrade,
          allowPoints,
        },
        include: listingInclude,
      });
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

    await prisma.$transaction([
      // Las propuestas pendientes que ofrecían esta publicación ya no se pueden cumplir.
      prisma.offer.updateMany({
        where: { counterListingId: id, status: "PENDING" },
        data: { status: "REJECTED", respondedAt: new Date() },
      }),
      prisma.listing.delete({ where: { id } }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
