import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { signToken, verifyPassword } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return jsonError("Faltan campos: email, password");
    }

    const user = await prisma.user.findUnique({ where: { email }, include: { city: true } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return jsonError("Credenciales inválidas", 401);
    }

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
