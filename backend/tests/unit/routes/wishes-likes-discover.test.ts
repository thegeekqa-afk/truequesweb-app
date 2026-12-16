import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, authHeader } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { GET: likedListings } = await import("@/app/api/likes/route");
const { GET: suggestions } = await import("@/app/api/wishlist/suggestions/route");
const { GET: discover } = await import("@/app/api/discover/route");
const { GET: myOffers } = await import("@/app/api/offers/route");
const { keywords } = await import("@/lib/wishlistSuggestions");

const get = (url: string, auth = true) =>
  new Request(`http://test.local${url}`, { headers: auth ? authHeader() : {} });
const medellin = { id: "c-med", name: "Medellín", country: "Colombia" };

describe("GET /api/likes (artículos que me gustaron)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("exige sesión", async () => {
    expect((await likedListings(get("/api/likes", false))).status).toBe(401);
  });

  it("devuelve las publicaciones con me gusta del usuario, la más reciente primero", async () => {
    const likedAt = new Date("2026-12-16T10:00:00Z");
    prismaMock.like.findMany.mockResolvedValue([{ createdAt: likedAt, listing: { id: "l1", title: "Guitarra" } }]);
    const res = await likedListings(get("/api/likes"));
    expect(await res.json()).toEqual([{ id: "l1", title: "Guitarra", likedAt: likedAt.toISOString() }]);
    expect(prismaMock.like.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { likerId: USER.userId }, orderBy: { createdAt: "desc" } })
    );
  });
});

describe("GET /api/wishlist/suggestions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("extrae palabras clave de 2+ letras, sin repetir", () => {
    expect(keywords("  Bici  bici de RUTA a ")).toEqual(["bici", "de", "ruta"]);
    expect(keywords("")).toEqual([]);
  });

  it("sin texto no consulta nada", async () => {
    const res = await suggestions(get("/api/wishlist/suggestions?q=a"));
    expect(await res.json()).toEqual({ city: null, items: [] });
    expect(prismaMock.listing.findMany).not.toHaveBeenCalled();
  });

  it("usa la ciudad del usuario y filtra por país, ciudad y cada palabra", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: USER.userId, city: medellin });
    prismaMock.listing.findMany.mockResolvedValue([{ id: "l1" }]);
    const res = await suggestions(get("/api/wishlist/suggestions?q=bici%20ruta"));
    expect(await res.json()).toEqual({ city: medellin, items: [{ id: "l1" }] });
    const { where } = prismaMock.listing.findMany.mock.calls[0][0];
    expect(where).toMatchObject({ status: "ACTIVE", ownerId: { not: USER.userId } });
    expect(where.AND).toEqual([
      { OR: [{ cityId: "c-med" }, { country: "Colombia", cityName: "Medellín" }] },
      { OR: [{ title: { contains: "bici" } }, { description: { contains: "bici" } }] },
      { OR: [{ title: { contains: "ruta" } }, { description: { contains: "ruta" } }] },
    ]);
  });

  it("prefiere la ciudad elegida en el formulario", async () => {
    prismaMock.city.findUnique.mockResolvedValue({ id: "c-bog", name: "Bogotá", country: "Colombia" });
    prismaMock.listing.findMany.mockResolvedValue([]);
    await suggestions(get("/api/wishlist/suggestions?q=bici&cityId=c-bog"));
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.listing.findMany.mock.calls[0][0].where.AND[0]).toEqual({
      OR: [{ cityId: "c-bog" }, { country: "Colombia", cityName: "Bogotá" }],
    });
  });

  it("sin ciudad (ni elegida ni registrada) no sugiere nada", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: USER.userId, city: null });
    const res = await suggestions(get("/api/wishlist/suggestions?q=bici"));
    expect(await res.json()).toEqual({ city: null, items: [] });
  });

  it("404 si la ciudad elegida no existe", async () => {
    prismaMock.city.findUnique.mockResolvedValue(null);
    expect((await suggestions(get("/api/wishlist/suggestions?q=bici&cityId=nope"))).status).toBe(404);
  });
});

describe("GET /api/discover (solo el país del usuario)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.like.findMany.mockResolvedValue([]);
    prismaMock.listing.findMany.mockResolvedValue([]);
  });

  it("filtra por el país de la ciudad con la que se registró", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ city: { country: "México" } });
    await discover(get("/api/discover"));
    expect(prismaMock.listing.findMany.mock.calls[0][0].where).toMatchObject({
      OR: [{ country: "México" }, { city: { country: "México" } }],
    });
  });

  it("sin ciudad registrada no filtra por país", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ city: null });
    await discover(get("/api/discover"));
    expect(prismaMock.listing.findMany.mock.calls[0][0].where.OR).toBeUndefined();
  });
});

describe("GET /api/offers (enviadas)", () => {
  it("incluye el dueño de la publicación pedida", async () => {
    vi.clearAllMocks();
    prismaMock.offer.findMany.mockResolvedValue([]);
    await myOffers(get("/api/offers"));
    const sentQuery = prismaMock.offer.findMany.mock.calls.find((c) => c[0].where.senderId)![0];
    expect(sentQuery.include.listing.select.owner).toEqual({ select: { id: true, name: true } });
  });
});
