import { expect, test } from "../support/fixtures";

test.describe("Datos de referencia", { tag: ["@readonly", "@smoke"] }, () => {
  test("GET /api/categories lista las categorías ordenadas por nombre", async ({ api }) => {
    const categories = await api.categories();
    expect(categories.length).toBeGreaterThanOrEqual(37);
    for (const c of categories) {
      expect(c).toEqual(expect.objectContaining({ id: expect.any(String), name: expect.any(String), slug: expect.stringMatching(/^[a-z0-9-]+$/) }));
    }
    const names = categories.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "es")));
    expect(categories.map((c) => c.slug)).toEqual(
      expect.arrayContaining(["electronica", "servicios", "videojuegos-consolas", "mascotas"])
    );
  });

  test("GET /api/cities incluye ciudades con coordenadas", async ({ api }) => {
    const res = await api.get("/cities");
    expect(res.status()).toBe(200);
    const cities = await res.json();
    expect(cities).toEqual(
      expect.arrayContaining([expect.objectContaining({ country: "España", name: "Madrid", latitude: expect.any(Number) })])
    );
  });

  test("GET /api/listings pagina de 12 en 12 y expone dueño, país, ciudad y estado", async ({ api }) => {
    const res = await api.get("/listings?page=1");
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ page: 1, pageSize: 12, total: expect.any(Number) });
    expect(body.items.length).toBeLessThanOrEqual(12);
    for (const l of body.items) {
      expect(l).toEqual(
        expect.objectContaining({
          owner: expect.objectContaining({ name: expect.any(String) }),
          country: expect.any(String),
          cityName: expect.any(String),
          condition: expect.stringMatching(/^(NEW|LIKE_NEW|GOOD|FAIR|POOR)$/),
        })
      );
      // El hash de la contraseña o el email del dueño nunca se exponen.
      expect(Object.keys(l.owner).sort()).toEqual(["id", "name"]);
    }
  });

  test("GET /api/listings?pageSize=15 devuelve las 15 más recientes con fecha de publicación", async ({ api }) => {
    const body = await (await api.get("/listings?page=1&pageSize=15")).json();
    expect(body.pageSize).toBe(15);
    expect(body.items.length).toBeLessThanOrEqual(15);
    expect(body.items.length).toBe(Math.min(15, body.total));

    const dates = body.items.map((l: { createdAt: string }) => l.createdAt);
    for (const d of dates) expect(new Date(d).toISOString()).toBe(d);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test("pageSize se limita a 50", async ({ api }) => {
    expect((await (await api.get("/listings?pageSize=500")).json()).pageSize).toBe(50);
  });

  test("una publicación inexistente devuelve 404", async ({ api }) => {
    expect((await api.get("/listings/no-existe")).status()).toBe(404);
  });

  test("las rutas privadas exigen autenticación", async ({ api }) => {
    for (const path of ["/auth/me", "/matches", "/discover", "/notifications", "/wishlist"]) {
      expect((await api.get(path)).status(), path).toBe(401);
    }
  });
});
