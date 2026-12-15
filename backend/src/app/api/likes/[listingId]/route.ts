import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError } from "@/lib/http";

type Params = { params: Promise<{ listingId: string }> };

export async function DELETE(request: Request, { params }: Params) {
  try {
    const payload = requireAuth(request);
    const { listingId } = await params;

    await prisma.like.deleteMany({ where: { likerId: payload.userId, listingId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
