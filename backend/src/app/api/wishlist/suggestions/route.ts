import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";
import { MAX_SUGGESTIONS, keywords } from "@/lib/wishlistSuggestions";

/**
 * Publicaciones activas de otros usuarios que coinciden con lo que se está
 * escribiendo en "Mis deseos" y están en el mismo país y ciudad.
 * La ciudad es la elegida en el formulario (?cityId=) o, si no, la del usuario.
 */
export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    const { searchParams } = new URL(request.url);
    const words = keywords(searchParams.get("q"));
    if (words.length === 0) return NextResponse.json({ city: null, items: [] });

    const cityId = searchParams.get("cityId");
    const city = cityId
      ? await prisma.city.findUnique({ where: { id: cityId } })
      : (await prisma.user.findUnique({ where: { id: payload.userId }, include: { city: true } }))?.city ?? null;
    if (cityId && !city) return jsonError("cityId no existe", 404);
    if (!city) return NextResponse.json({ city: null, items: [] });

    const items = await prisma.listing.findMany({
      where: {
        status: "ACTIVE",
        ownerId: { not: payload.userId },
        AND: [
          { OR: [{ cityId: city.id }, { country: city.country, cityName: city.name }] },
          ...words.map((w) => ({ OR: [{ title: { contains: w } }, { description: { contains: w } }] })),
        ],
      },
      include: {
        images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
        category: true,
        owner: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: MAX_SUGGESTIONS,
    });

    return NextResponse.json({ city: { id: city.id, name: city.name, country: city.country }, items });
  } catch (err) {
    return handleRouteError(err);
  }
}
