import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { haversineDistanceKm } from "@/lib/geo";

const listingInclude = {
  images: { orderBy: { sortOrder: "asc" as const } },
  category: true,
  city: true,
  owner: { select: { id: true, name: true } },
};

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const categorySlug = searchParams.get("category");
    const cityId = searchParams.get("cityId");
    const radiusKm = searchParams.get("radiusKm") ? Number(searchParams.get("radiusKm")) : null;

    // Solo publicaciones del país con el que se registró el usuario (el de su ciudad).
    const me = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { city: { select: { country: true } } },
    });
    const country = me?.city?.country ?? null;

    const alreadyLiked = await prisma.like.findMany({
      where: { likerId: payload.userId },
      select: { listingId: true },
    });

    const where = {
      status: "ACTIVE" as const,
      ownerId: { not: payload.userId },
      id: { notIn: alreadyLiked.map((l) => l.listingId) },
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(country ? { OR: [{ country }, { city: { country } }] } : {}),
    };

    const candidates = await prisma.listing.findMany({
      where,
      include: listingInclude,
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    if (cityId && radiusKm) {
      const refCity = await prisma.city.findUnique({ where: { id: cityId } });
      if (!refCity) return jsonError("cityId de referencia no existe", 404);

      const filtered = candidates
        // Solo las publicaciones enlazadas a una ciudad conocida tienen coordenadas.
        .flatMap((l) => (l.city ? [{ listing: l, distanceKm: haversineDistanceKm(refCity, l.city) }] : []))
        .filter((x) => x.distanceKm <= radiusKm)
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 20)
        .map((x) => ({ ...x.listing, distanceKm: Math.round(x.distanceKm) }));

      return NextResponse.json(filtered);
    }

    return NextResponse.json(candidates.slice(0, 20));
  } catch (err) {
    return handleRouteError(err);
  }
}
