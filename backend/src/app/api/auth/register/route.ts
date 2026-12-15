import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signToken } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, password, cityId } = body as {
      name?: string;
      email?: string;
      password?: string;
      cityId?: string;
    };

    if (!name || !email || !password) {
      return jsonError("Faltan campos: name, email, password");
    }
    if (password.length < 8) {
      return jsonError("La contraseña debe tener al menos 8 caracteres");
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return jsonError("Ya existe una cuenta con ese email", 409);
    }

    if (cityId) {
      const city = await prisma.city.findUnique({ where: { id: cityId } });
      if (!city) return jsonError("cityId no existe", 404);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, cityId },
      include: { city: true },
    });

    const token = signToken({ userId: user.id, email: user.email });
    return NextResponse.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        city: user.city,
        pointsBalance: user.pointsBalance,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
