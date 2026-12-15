import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  try {
    const cities = await prisma.city.findMany({
      orderBy: [{ country: "asc" }, { name: "asc" }],
    });
    return NextResponse.json(cities);
  } catch (err) {
    return handleRouteError(err);
  }
}
