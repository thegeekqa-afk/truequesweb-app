import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

/** Todas las publicaciones del usuario (cualquier estado) y su conteo por estado. */
export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const items = await prisma.listing.findMany({
      where: { ownerId: payload.userId },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        category: true,
        city: true,
        owner: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const counts = { total: items.length, active: 0, inactive: 0, traded: 0 };
    for (const listing of items) {
      if (listing.status === "ACTIVE") counts.active++;
      else if (listing.status === "INACTIVE") counts.inactive++;
      else counts.traded++;
    }

    return NextResponse.json({ items, counts });
  } catch (err) {
    return handleRouteError(err);
  }
}
