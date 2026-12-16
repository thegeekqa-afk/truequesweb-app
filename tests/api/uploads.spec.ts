import { solidPng } from "../support/files";
import { expect, test } from "../support/fixtures";

test.describe("Subida y entrega de fotos", () => {
  test("sube una foto y la sirve con el tipo correcto", async ({ api, user, request }) => {
    const url = await api.uploadPhoto(user);
    expect(url).toMatch(/\/uploads\/listings\/[0-9a-f-]{36}\.png$/);

    const res = await request.get(url);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  });

  test("exige autenticación", async ({ api }) => {
    const res = await api.upload(undefined, { name: "a.png", mimeType: "image/png", buffer: solidPng() });
    expect(res.status()).toBe(401);
  });

  test("rechaza HTML disfrazado de imagen", async ({ api, user }) => {
    const res = await api.upload(user, { name: "x.png", mimeType: "text/html", buffer: Buffer.from("<script>") });
    expect(res.status()).toBe(400);
  });

  test("rechaza archivos de más de 2MB", async ({ api, user }) => {
    const res = await api.upload(user, {
      name: "grande.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.alloc(2 * 1024 * 1024 + 1),
    });
    expect(res.status()).toBe(400);
  });

  test("no sirve rutas fuera de la carpeta de fotos", { tag: "@readonly" }, async ({ request }) => {
    for (const path of ["/uploads/listings/no-existe.png", "/uploads/listings/x.txt"]) {
      expect((await request.get(path)).status(), path).toBe(404);
    }
    // Un intento de path traversal puede cortarlo el CDN (400) o la app (404):
    // lo que importa es que nunca se sirva el archivo.
    const traversal = await request.get("/uploads/..%2F..%2Fpackage.json");
    expect([400, 404]).toContain(traversal.status());
    expect(await traversal.text()).not.toContain('"dependencies"');
  });
});
