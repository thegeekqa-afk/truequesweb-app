import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/guard";
import { handleRouteError, jsonError } from "@/lib/http";

export async function GET(request: Request) {
  try {
    const payload = requireAuth(request);
    const items = await prisma.wishlistItem.findMany({
      where: { userId: payload.userId },
      include: { category: true, city: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(items);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: Request) {
  try {
    const payload = requireAuth(request);
    const { title, description, categoryId, cityId } = (await request.json()) as {
      title?: string;
      description?: string;
      categoryId?: string;
      cityId?: string;
    };

    if (!title) return jsonError("Falta el campo title");

    const item = await prisma.wishlistItem.create({
      data: { userId: payload.userId, title, description, categoryId, cityId },
      include: { category: true, city: true },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
