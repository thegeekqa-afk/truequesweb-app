import { signToken } from "@/lib/auth";

export const USER = { userId: "user-1", email: "user1@example.test" };

export function authHeader(user = USER) {
  return { authorization: `Bearer ${signToken(user)}` };
}

export function jsonRequest(url: string, body: unknown, { auth = true, method = "POST" } = {}) {
  return new Request(`http://test.local${url}`, {
    method,
    headers: { "content-type": "application/json", ...(auth ? authHeader() : {}) },
    body: JSON.stringify(body),
  });
}

/** Contexto de ruta dinámica de Next 15 (params es una Promise). */
export function routeParams<T extends Record<string, unknown>>(params: T) {
  return { params: Promise.resolve(params) };
}
