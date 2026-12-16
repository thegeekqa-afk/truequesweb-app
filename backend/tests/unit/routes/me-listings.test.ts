import { describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";
import { USER, authHeader } from "../../helpers/requests";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { GET } = await import("@/app/api/me/listings/route");

describe("GET /api/me/listings", () => {
  it("devuelve todas mis publicaciones con el conteo por estado", async () => {
    prismaMock.listing.findMany.mockResolvedValue([
      { id: "a", status: "ACTIVE" },
      { id: "b", status: "ACTIVE" },
      { id: "c", status: "INACTIVE" },
      { id: "d", status: "TRADED" },
    ]);
    const res = await GET(new Request("http://test.local/api/me/listings", { headers: authHeader() }));
    const body = await res.json();
    expect(body.counts).toEqual({ total: 4, active: 2, inactive: 1, traded: 1 });
    expect(body.items).toHaveLength(4);
    expect(prismaMock.listing.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: USER.userId }, orderBy: { createdAt: "desc" } })
    );
  });

  it("401 sin sesión", async () => {
    expect((await GET(new Request("http://test.local/api/me/listings"))).status).toBe(401);
  });
});
