import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { id } = await params;

    const item = await prisma.wishlistItem.findUnique({ where: { id } });
    if (!item) return jsonError("No encontrado", 404);
    if (item.userId !== payload.userId) {
      return jsonError("No puedes borrar un deseo que no es tuyo", 403);
    }

    await prisma.wishlistItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
