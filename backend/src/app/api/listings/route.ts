import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { haversineDistanceKm } from "@/lib/geo";
import { matchWishlistsForNewListing } from "@/lib/notifications";
import type { ListingCondition, ListingType } from "@prisma/client";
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


const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

/** pageSize opcional (p. ej. la portada pide las últimas 15); entero entre 1 y 50. */
function parsePageSize(raw: string | null) {
  const n = Number(raw);
  if (!raw || !Number.isInteger(n) || n < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(n, MAX_PAGE_SIZE);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const q = searchParams.get("q");
    const type = searchParams.get("type");
    const cityId = searchParams.get("cityId");
    const radiusKm = searchParams.get("radiusKm") ? Number(searchParams.get("radiusKm")) : null;
    const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
    const pageSize = parsePageSize(searchParams.get("pageSize"));

    const where = {
      status: "ACTIVE" as const,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(type === "item" || type === "service"
        ? { listingType: type.toUpperCase() as ListingType }
        : {}),
      ...(q
        ? {
            OR: [{ title: { contains: q } }, { description: { contains: q } }],
          }
        : {}),
    };

    if (cityId && radiusKm) {
      const refCity = await prisma.city.findUnique({ where: { id: cityId } });
      if (!refCity) return jsonError("cityId de referencia no existe", 404);

      const all = await prisma.listing.findMany({
        where,
        include: listingInclude,
        orderBy: { createdAt: "desc" },
      });

      const withDistance = all
        // Solo las publicaciones enlazadas a una ciudad conocida tienen coordenadas.
        .flatMap((l) => (l.city ? [{ listing: l, distanceKm: haversineDistanceKm(refCity, l.city) }] : []))
        .filter((x) => x.distanceKm <= radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm);

      const total = withDistance.length;
      const pageItems = withDistance
        .slice((page - 1) * pageSize, page * pageSize)
        .map((x) => ({ ...x.listing, distanceKm: Math.round(x.distanceKm) }));

      return NextResponse.json({ items: pageItems, total, page, pageSize });
    }

    const [items, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        include: listingInclude,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.listing.count({ where }),
    ]);

    return NextResponse.json({ items, total, page, pageSize });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: Request) {
  try {
    const payload = requireAuth(request);
    const body = await request.json();
    const {
      title,
      description,
      condition,
      wantedExchange,
      country,
      cityName,
      categoryId,
      imageUrls,
      listingType,
      durationMinutes,
      pointsValue,
      allowDirectTrade,
      allowPoints,
      allowHybrid,
    } = body as {
      title?: string;
      description?: string;
      condition?: string;
      wantedExchange?: string;
      country?: string;
      cityName?: string;
      categoryId?: string;
      imageUrls?: string[];
      listingType?: string;
      durationMinutes?: number;
      pointsValue?: number;
      allowDirectTrade?: boolean;
      allowPoints?: boolean;
      allowHybrid?: boolean;
    };

    const isService = listingType === "SERVICE";

    // Mínimo obligatorio: título, descripción, qué busca a cambio, categoría,
    // estado (en objetos), país, ciudad y exactamente una foto.
    if (!title?.trim() || !description?.trim() || !wantedExchange?.trim() || !categoryId) {
      return jsonError("Faltan campos: título, descripción, qué buscas a cambio y categoría");
    }
    if (!isService && !VALID_CONDITIONS.includes(condition as ListingCondition)) {
      return jsonError("Indica el estado del artículo (de 1 a 5 estrellas)");
    }
    if (!isValidCountry(country)) {
      return jsonError("Selecciona un país de la lista");
    }
    const cleanCity = normalizeCityName(cityName);
    if (!cleanCity) {
      return jsonError("Escribe la ciudad (entre 2 y 80 caracteres)");
    }
    if (!Array.isArray(imageUrls) || imageUrls.length !== MAX_IMAGES || !imageUrls.every(isValidUploadUrl)) {
      return jsonError("Cada publicación necesita exactamente una foto");
    }

    if (isService && (!durationMinutes || durationMinutes <= 0)) {
      return jsonError("Los servicios requieren una duración en minutos");
    }
    if ((allowPoints || allowHybrid) && (!pointsValue || pointsValue <= 0)) {
      return jsonError("Si habilitas puntos o híbrido, pointsValue debe ser mayor a 0");
    }

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) return jsonError("categoryId no existe", 404);
    const cityId = await resolveKnownCityId(country, cleanCity);

    const listing = await prisma.listing.create({
      data: {
        title,
        description,
        wantedExchange,
        country,
        cityName: cleanCity,
        cityId,
        // Los servicios no tienen estado: se guarda el valor neutro por defecto.
        condition: isService ? "GOOD" : (condition as ListingCondition),
        ownerId: payload.userId,
        categoryId,
        listingType: isService ? "SERVICE" : "ITEM",
        durationMinutes: isService ? durationMinutes : null,
        pointsValue: pointsValue ?? null,
        allowDirectTrade: allowDirectTrade ?? true,
        allowPoints: allowPoints ?? false,
        allowHybrid: allowHybrid ?? false,
        images: {
          create: imageUrls.map((url, i) => ({ url, sortOrder: i })),
        },
      },
      include: listingInclude,
    });

    matchWishlistsForNewListing(listing).catch((err) => console.error("wishlist match error", err));

    return NextResponse.json(listing, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
