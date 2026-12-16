import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, api, clearToken, getToken, setToken } from "@/lib/apiClient";

function mockFetch(status: number, body: unknown, json = true) {
  const fn = vi.fn().mockResolvedValue(
    new Response(json ? JSON.stringify(body) : String(body), {
      status,
      headers: { "content-type": json ? "application/json" : "text/plain" },
    })
  );
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("apiClient", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("guarda y borra el token", () => {
    setToken("abc");
    expect(getToken()).toBe("abc");
    clearToken();
    expect(getToken()).toBeNull();
  });

  it("envía el token como Bearer y el cuerpo como JSON", async () => {
    setToken("tok");
    const fetchMock = mockFetch(200, { ok: true });
    await expect(api.post("/likes", { listingId: "l1" })).resolves.toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/likes");
    const headers = new Headers(init.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ listingId: "l1" }));
  });

  it("no fija Content-Type al subir FormData (lo pone el navegador)", async () => {
    const fetchMock = mockFetch(201, { url: "/uploads/listings/a.jpg" });
    await api.post("/uploads", new FormData());
    const headers = new Headers(fetchMock.mock.calls[0][1].headers);
    expect(headers.has("Content-Type")).toBe(false);
    expect(headers.has("Authorization")).toBe(false);
  });

  it("lanza ApiError con el mensaje y el status del servidor", async () => {
    mockFetch(400, { error: "Cada publicación necesita exactamente una foto" });
    const err = await api.post("/listings", {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, message: "Cada publicación necesita exactamente una foto" });
  });

  it("usa un mensaje genérico si la respuesta de error no es JSON", async () => {
    mockFetch(502, "Bad gateway", false);
    await expect(api.get("/listings")).rejects.toMatchObject({ status: 502, message: "Error de red" });
  });
});
