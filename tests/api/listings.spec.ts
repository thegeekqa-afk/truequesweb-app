import { listingData, type ListingInput } from "../support/data";
import { expect, test } from "../support/fixtures";

test.describe("Publicaciones", () => {
  test("crea un objeto con foto, estado, país y ciudad libre", async ({ api, user }) => {
    const listing = await api.createListing(user, { condition: "POOR", country: "Colombia", cityName: "  Medellin " });
    expect(listing).toMatchObject({
      condition: "POOR",
      country: "Colombia",
      cityName: "Medellin",
      owner: { id: user.user.id },
      images: [expect.objectContaining({ url: expect.stringContaining("/uploads/listings/") })],
    });
    // "Medellin" sin tilde se enlaza a la ciudad conocida "Medellín" (filtro por distancia).
    expect(listing.city?.name).toBe("Medellín");
  });

  test("registra la fecha y hora de publicación", async ({ api, user }) => {
    const before = Date.now();
    const listing = await api.createListing(user);
    const publishedAt = new Date(listing.createdAt).getTime();
    // Tolerancia por diferencia de reloj entre el runner y el servidor.
    expect(Math.abs(publishedAt - before)).toBeLessThan(2 * 60_000);

    const detail = await (await api.get(`/listings/${listing.id}`)).json();
    expect(detail.createdAt).toBe(listing.createdAt);
  });

  test("una ciudad desconocida se guarda como texto libre sin enlace", async ({ api, user }) => {
    const listing = await api.createListing(user, { country: "Colombia", cityName: "Envigado" });
    expect(listing).toMatchObject({ cityName: "Envigado", cityId: null });
  });

  test("un servicio no lleva estado pero sí duración", async ({ api, user }) => {
    const category = await api.category("servicios");
    const photo = await api.uploadPhoto(user);
    const res = await api.post(
      "/listings",
      listingData(category.id, photo, { listingType: "SERVICE", durationMinutes: 45, condition: undefined }),
      user
    );
    expect(res.status()).toBe(201);
    expect(await res.json()).toMatchObject({ listingType: "SERVICE", durationMinutes: 45 });
  });

  test.describe("campos obligatorios", () => {
    const invalid: [string, Partial<ListingInput>][] = [
      ["sin título", { title: "" }],
      ["sin descripción", { description: " " }],
      ["sin qué busca a cambio", { wantedExchange: "" }],
      ["sin categoría", { categoryId: undefined }],
      ["objeto sin estado", { condition: undefined }],
      ["estado inválido", { condition: "ROTO" }],
      ["país que no es de habla hispana", { country: "Brasil" }],
      ["sin ciudad", { cityName: "" }],
      ["sin foto", { imageUrls: [] }],
      ["dos fotos", { imageUrls: ["DUP", "DUP"] }],
      ["foto de otro sitio", { imageUrls: ["https://ejemplo.test/foto.jpg"] }],
    ];

    for (const [name, override] of invalid) {
      test(`rechaza ${name}`, async ({ api, user }) => {
        const category = await api.category("electronica");
        const photo = await api.uploadPhoto(user);
        const body = listingData(category.id, photo, override);
        if (override.imageUrls?.[0] === "DUP") body.imageUrls = [photo, photo];
        const res = await api.post("/listings", body, user);
        expect(res.status()).toBe(400);
        expect((await res.json()).error).toEqual(expect.any(String));
      });
    }
  });

  test("busca por texto y filtra por tipo y categoría", async ({ api, user }) => {
    const listing = await api.createListing(user, { title: `Tocadiscos vintage ${user.user.id}` });
    const byText = await (await api.get(`/listings?q=${encodeURIComponent(user.user.id)}`)).json();
    expect(byText.items.map((l: { id: string }) => l.id)).toContain(listing.id);

    const services = await (await api.get(`/listings?type=service&q=${encodeURIComponent(user.user.id)}`)).json();
    expect(services.items).toHaveLength(0);

    const byCategory = await (await api.get(`/listings?category=electronica&q=${encodeURIComponent(user.user.id)}`)).json();
    expect(byCategory.items).toHaveLength(1);
  });

  test("el filtro por distancia solo devuelve publicaciones cercanas con ciudad conocida", async ({ api, user }) => {
    const madrid = await api.createListing(user, { country: "España", cityName: "Madrid" });
    const bogota = await api.createListing(user, { country: "Colombia", cityName: "Bogotá" });
    const cities = await (await api.get("/cities")).json();
    const madridCity = cities.find((c: { name: string }) => c.name === "Madrid");

    const near = await (await api.get(`/listings?cityId=${madridCity.id}&radiusKm=50`)).json();
    const ids = near.items.map((l: { id: string }) => l.id);
    expect(ids).toContain(madrid.id);
    expect(ids).not.toContain(bogota.id);
    expect(near.items.find((l: { id: string }) => l.id === madrid.id).distanceKm).toBe(0);
  });

  test("solo el dueño puede editar o borrar su publicación", async ({ api, user }) => {
    const listing = await api.createListing(user);
    const intruder = await api.register("Intruso");

    expect((await api.put(`/listings/${listing.id}`, { title: "Hackeado" }, intruder)).status()).toBe(403);
    expect((await api.delete(`/listings/${listing.id}`, intruder)).status()).toBe(403);
    expect((await api.delete(`/listings/${listing.id}`)).status()).toBe(401);

    const edited = await api.put(`/listings/${listing.id}`, { country: "México", cityName: "guadalajara" }, user);
    expect(edited.status()).toBe(200);
    expect(await edited.json()).toMatchObject({ country: "México", city: expect.objectContaining({ name: "Guadalajara" }) });

    expect((await api.delete(`/listings/${listing.id}`, user)).status()).toBe(200);
    expect((await api.get(`/listings/${listing.id}`)).status()).toBe(404);
  });
});
