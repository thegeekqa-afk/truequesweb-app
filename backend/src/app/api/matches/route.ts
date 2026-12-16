import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";
import { matchInclude, matchView } from "@/lib/matching";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);

    const matches = await prisma.match.findMany({
      where: { OR: [{ userAId: payload.userId }, { userBId: payload.userId }] },
      // Los trueques recién aceptados también suben al principio.
      orderBy: [{ tradedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
      include: {
        ...matchInclude,
        chatMessages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
    });

    const views = matches.map((m) => ({ view: matchView(m, payload.userId), last: m.chatMessages[0] ?? null }));
    const otherUsers = await prisma.user.findMany({
      where: { id: { in: views.map((v) => v.view.otherUserId) } },
      select: { id: true, name: true },
    });
    const userById = new Map(otherUsers.map((u) => [u.id, u]));

    const result = views.map(({ view, last }) => ({
      id: view.id,
      createdAt: view.createdAt,
      tradedAt: view.tradedAt,
      tradePoints: view.tradePoints,
      otherUser: userById.get(view.otherUserId) ?? { id: view.otherUserId, name: "Usuario" },
      myListing: view.myListing,
      theirListing: view.theirListing,
      lastMessage: last,
    }));

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
