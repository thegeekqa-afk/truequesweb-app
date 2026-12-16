import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

// Solo la foto principal: basta para la miniatura del perfil.
const cover = { orderBy: { sortOrder: "asc" as const }, take: 1, select: { url: true } };

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const [sent, received] = await Promise.all([
      prisma.offer.findMany({
        where: { senderId: payload.userId },
        include: {
          listing: {
            select: { id: true, title: true, ownerId: true, images: cover, owner: { select: { id: true, name: true } } },
          },
          counterListing: { select: { id: true, title: true, images: cover } },
          match: { select: { id: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.offer.findMany({
        where: { listing: { ownerId: payload.userId } },
        include: {
          listing: { select: { id: true, title: true, images: cover } },
          sender: { select: { id: true, name: true } },
          counterListing: { select: { id: true, title: true, images: cover } },
          match: { select: { id: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ sent, received });
  } catch (err) {
    return handleRouteError(err);
  }
}
