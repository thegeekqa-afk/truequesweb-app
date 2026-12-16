import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { GET } = await import("@/app/api/listings/route");

const list = (query = "") => GET(new Request(`http://test.local/api/listings${query}`));

describe("GET /api/listings (paginación)", () => {
  beforeEach(() => {
    prismaMock.listing.findMany.mockResolvedValue([]);
    prismaMock.listing.count.mockResolvedValue(30);
  });

  it("devuelve las más recientes primero, 12 por página por defecto", async () => {
    const body = await (await list()).json();
    expect(body).toEqual({ items: [], total: 30, page: 1, pageSize: 12 });
    expect(prismaMock.listing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { createdAt: "desc" }, skip: 0, take: 12 })
    );
  });

  it("acepta pageSize (la portada pide 15)", async () => {
    const body = await (await list("?page=2&pageSize=15")).json();
    expect(body.pageSize).toBe(15);
    expect(prismaMock.listing.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 15, take: 15 }));
  });

  it("limita pageSize a 50", async () => {
    expect((await (await list("?pageSize=500")).json()).pageSize).toBe(50);
  });

  it.each(["0", "-3", "abc", "2.5"])("ignora pageSize inválido (%s)", async (raw) => {
    expect((await (await list(`?pageSize=${raw}`)).json()).pageSize).toBe(12);
  });

  it.each(["0", "-1", "abc"])("usa la página 1 con page inválido (%s)", async (raw) => {
    expect((await (await list(`?page=${raw}`)).json()).page).toBe(1);
  });

  it("solo lista publicaciones activas", async () => {
    await list();
    expect(prismaMock.listing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ status: "ACTIVE" }) })
    );
  });
});
