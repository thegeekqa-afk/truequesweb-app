import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { haversineDistanceKm } from "@/lib/geo";
import { matchWishlistsForNewListing } from "@/lib/notifications";
import type { ListingCondition, ListingType } from "@prisma/client";

const listingInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  category: true,
  city: true,
  owner: { select: { id: true, name: true } },
};

const MAX_IMAGES = 2;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const q = searchParams.get("q");
    const type = searchParams.get("type");
    const cityId = searchParams.get("cityId");
    const radiusKm = searchParams.get("radiusKm") ? Number(searchParams.get("radiusKm")) : null;
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const pageSize = 12;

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
        .map((l) => ({ listing: l, distanceKm: haversineDistanceKm(refCity, l.city) }))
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

const VALID_CONDITIONS: ListingCondition[] = ["NEW", "LIKE_NEW", "GOOD", "FAIR"];

export async function POST(request: Request) {
  try {
    const payload = requireAuth(request);
    const body = await request.json();
    const {
      title,
      description,
      condition,
      wantedExchange,
      cityId,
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
      cityId?: string;
      categoryId?: string;
      imageUrls?: string[];
      listingType?: string;
      durationMinutes?: number;
      pointsValue?: number;
      allowDirectTrade?: boolean;
      allowPoints?: boolean;
      allowHybrid?: boolean;
    };

    if (!title || !description || !wantedExchange || !categoryId || !cityId) {
      return jsonError("Faltan campos: title, description, wantedExchange, categoryId, cityId");
    }
    if (condition && !VALID_CONDITIONS.includes(condition as ListingCondition)) {
      return jsonError("condition inválida");
    }
    if ((imageUrls?.length ?? 0) > MAX_IMAGES) {
      return jsonError(`Máximo ${MAX_IMAGES} fotos por publicación`);
    }

    const isService = listingType === "SERVICE";
    if (isService && (!durationMinutes || durationMinutes <= 0)) {
      return jsonError("Los servicios requieren una duración en minutos");
    }
    if ((allowPoints || allowHybrid) && (!pointsValue || pointsValue <= 0)) {
      return jsonError("Si habilitas puntos o híbrido, pointsValue debe ser mayor a 0");
    }

    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) return jsonError("categoryId no existe", 404);
    const city = await prisma.city.findUnique({ where: { id: cityId } });
    if (!city) return jsonError("cityId no existe", 404);

    const listing = await prisma.listing.create({
      data: {
        title,
        description,
        wantedExchange,
        cityId,
        condition: (condition as ListingCondition) ?? "GOOD",
        ownerId: payload.userId,
        categoryId,
        listingType: isService ? "SERVICE" : "ITEM",
        durationMinutes: isService ? durationMinutes : null,
        pointsValue: pointsValue ?? null,
        allowDirectTrade: allowDirectTrade ?? true,
        allowPoints: allowPoints ?? false,
        allowHybrid: allowHybrid ?? false,
        images: {
          create: (imageUrls ?? []).slice(0, MAX_IMAGES).map((url, i) => ({ url, sortOrder: i })),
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
