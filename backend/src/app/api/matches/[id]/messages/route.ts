import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

async function assertParticipant(matchId: string, userId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) return null;
  if (match.userAId !== userId && match.userBId !== userId) return null;
  return match;
}

export async function GET(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const match = await assertParticipant(id, payload.userId);
    if (!match) return jsonError("Match no encontrado", 404);

    const messages = await prisma.chatMessage.findMany({
      where: { matchId: id },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(messages);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const match = await assertParticipant(id, payload.userId);
    if (!match) return jsonError("Match no encontrado", 404);

    const { content } = (await request.json()) as { content?: string };
    if (!content?.trim()) return jsonError("Falta el campo content");

    const message = await prisma.chatMessage.create({
      data: { matchId: id, senderId: payload.userId, content },
    });

    return NextResponse.json(message, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
