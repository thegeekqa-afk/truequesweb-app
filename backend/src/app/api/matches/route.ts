import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const matches = await prisma.match.findMany({
      where: { OR: [{ userAId: payload.userId }, { userBId: payload.userId }] },
      orderBy: { createdAt: "desc" },
      include: {
        chatMessages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    const otherUserIds = matches.map((m) =>
      m.userAId === payload.userId ? m.userBId : m.userAId
    );
    const otherUsers = await prisma.user.findMany({
      where: { id: { in: otherUserIds } },
      select: { id: true, name: true },
    });
    const userById = new Map(otherUsers.map((u) => [u.id, u]));

    const result = matches.map((m) => {
      const otherId = m.userAId === payload.userId ? m.userBId : m.userAId;
      return {
        id: m.id,
        createdAt: m.createdAt,
        otherUser: userById.get(otherId) ?? { id: otherId, name: "Usuario" },
        lastMessage: m.chatMessages[0] ?? null,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
