import { NextResponse } from "next/server";
import { AuthError } from "./guard";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function handleRouteError(err: unknown) {
  if (err instanceof AuthError) {
    return jsonError(err.message, 401);
  }
  console.error(err);
  return jsonError("Error interno del servidor", 500);
}
