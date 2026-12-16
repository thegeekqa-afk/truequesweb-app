import { mkdtemp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { authHeader, routeParams } from "../../helpers/requests";

// UPLOADS_DIR se fija antes de importar los módulos (UPLOADS_ROOT se lee al importar).
const root = await mkdtemp(path.join(os.tmpdir(), "truequesweb-uploads-"));
vi.stubEnv("UPLOADS_DIR", root);
const { POST: upload } = await import("@/app/api/uploads/route");
const { GET: serve } = await import("@/app/uploads/[...path]/route");

const PNG_BYTES = Buffer.from("89504e470d0a1a0a", "hex");

function uploadRequest(file?: File, auth = true) {
  const form = new FormData();
  if (file) form.append("file", file);
  return new Request("http://test.local/api/uploads", {
    method: "POST",
    headers: auth ? authHeader() : {},
    body: form,
  });
}

describe("POST /api/uploads", () => {
  afterAll(() => rm(root, { recursive: true, force: true }));

  it("exige autenticación", async () => {
    const res = await upload(uploadRequest(new File([PNG_BYTES], "a.png", { type: "image/png" }), false));
    expect(res.status).toBe(401);
  });

  it("exige el campo file", async () => {
    expect((await upload(uploadRequest())).status).toBe(400);
  });

  it("rechaza tipos que no son imagen aunque el nombre diga .png", async () => {
    const res = await upload(uploadRequest(new File(["<script>"], "x.png", { type: "text/html" })));
    expect(res.status).toBe(400);
  });

  it("rechaza imágenes de más de 2MB", async () => {
    const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "big.jpg", { type: "image/jpeg" });
    expect((await upload(uploadRequest(big))).status).toBe(400);
  });

  it("guarda la imagen con un nombre UUID y la extensión del MIME, no del nombre", async () => {
    const res = await upload(uploadRequest(new File([PNG_BYTES], "foto.html", { type: "image/png" })));
    expect(res.status).toBe(201);
    const { url } = await res.json();
    expect(url).toMatch(/^\/uploads\/listings\/[0-9a-f-]{36}\.png$/);
    expect(await readdir(path.join(root, "listings"))).toContain(url.split("/").pop());
  });
});

describe("GET /uploads/[...path]", () => {
  beforeAll(async () => {
    await mkdir(path.join(root, "listings"), { recursive: true });
    await writeFile(path.join(root, "listings", "foto-1.png"), PNG_BYTES);
    await writeFile(path.join(root, "listings", "nota.txt"), "hola");
  });

  it("sirve una imagen existente con caché inmutable y nosniff", async () => {
    const res = await serve(new Request("http://test.local"), routeParams({ path: ["listings", "foto-1.png"] }));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("cache-control")).toContain("immutable");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it.each([
    [["listings", "no-existe.png"]],
    [["listings", "nota.txt"]],
    [["..", "secreto.png"]],
    [["listings", "..%2F..%2Fetc.png"]],
    [[]],
  ])("devuelve 404 para %j", async (segments) => {
    const res = await serve(new Request("http://test.local"), routeParams({ path: segments }));
    expect(res.status).toBe(404);
  });
});
