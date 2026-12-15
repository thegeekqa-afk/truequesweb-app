import { getBearerToken, verifyToken } from "./auth";

export class AuthError extends Error {}

export function requireAuth(request: Request) {
  const token = getBearerToken(request);
  const payload = token ? verifyToken(token) : null;
  if (!payload) {
    throw new AuthError("No autenticado");
  }
  return payload;
}
