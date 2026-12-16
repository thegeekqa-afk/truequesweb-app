import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

const MAX_UNREAD = 200;
const RECENT_READ = 30;

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    // Todas las no leídas (para que no se pierda ninguna) y las últimas leídas.
    const [unread, read] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: payload.userId, read: false },
        orderBy: { createdAt: "desc" },
        take: MAX_UNREAD,
      }),
      prisma.notification.findMany({
        where: { userId: payload.userId, read: true },
        orderBy: { createdAt: "desc" },
        take: RECENT_READ,
      }),
    ]);
    const notifications = [...unread, ...read].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return NextResponse.json(notifications);
  } catch (err) {
    return handleRouteError(err);
  }
}
