import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const { checkAndCreateMatch, matchView } = await import("@/lib/matching");

const bike = { id: "l-bike", title: "Bicicleta", images: [{ url: "/uploads/listings/bike.jpg" }] };
const camera = { id: "l-cam", title: "Cámara", images: [] };

describe("matchView", () => {
  const match = {
    id: "m1",
    userAId: "a",
    userBId: "b",
    createdAt: new Date("2026-01-01"),
    listingA: bike,
    listingB: camera,
  };

  it("desde A: su artículo es listingA y el del otro listingB", () => {
    expect(matchView(match, "a")).toMatchObject({
      otherUserId: "b",
      myListing: { id: "l-bike", title: "Bicicleta", imageUrl: "/uploads/listings/bike.jpg" },
      theirListing: { id: "l-cam", title: "Cámara", imageUrl: null },
    });
  });

  it("desde B: se invierten", () => {
    expect(matchView(match, "b")).toMatchObject({
      otherUserId: "a",
      myListing: { id: "l-cam" },
      theirListing: { id: "l-bike" },
    });
  });

  it("tolera artículos borrados (null)", () => {
    expect(matchView({ ...match, listingA: null }, "a").myListing).toBeNull();
  });
});

describe("checkAndCreateMatch", () => {
  beforeEach(() => {
    prismaMock.user.findUnique.mockImplementation(({ where }: { where: { id: string } }) =>
      Promise.resolve({ id: where.id, name: where.id.toUpperCase() })
    );
    prismaMock.notification.create.mockResolvedValue({});
  });

  it("no crea match al darse like a uno mismo", async () => {
    await expect(checkAndCreateMatch("a", { id: "l1", ownerId: "a", title: "x" })).resolves.toBeNull();
    expect(prismaMock.like.findFirst).not.toHaveBeenCalled();
  });

  it("no hay match sin like recíproco", async () => {
    prismaMock.like.findFirst.mockResolvedValue(null);
    await expect(checkAndCreateMatch("b", { id: "l-bike", ownerId: "a", title: "Bicicleta" })).resolves.toBeNull();
    expect(prismaMock.match.create).not.toHaveBeenCalled();
  });

  it("devuelve el match existente sin crear otro ni notificar", async () => {
    prismaMock.like.findFirst.mockResolvedValue({ listing: { id: "l-cam", title: "Cámara" } });
    prismaMock.match.findUnique.mockResolvedValue({ id: "m-old" });
    const result = await checkAndCreateMatch("b", { id: "l-bike", ownerId: "a", title: "Bicicleta" });
    expect(result).toEqual({ match: { id: "m-old" }, isNew: false });
    expect(prismaMock.match.create).not.toHaveBeenCalled();
    expect(prismaMock.notification.create).not.toHaveBeenCalled();
  });

  it("crea el match con el par ordenado y los artículos de cada lado", async () => {
    // "b" (liker) da like a la bicicleta de "a"; "a" ya había dado like a la cámara de "b".
    prismaMock.like.findFirst.mockResolvedValue({ listing: { id: "l-cam", title: "Cámara" } });
    prismaMock.match.findUnique.mockResolvedValue(null);
    prismaMock.match.create.mockImplementation(({ data }: { data: Record<string, string> }) =>
      Promise.resolve({ id: "m-new", ...data, listingA: bike, listingB: camera })
    );

    const result = await checkAndCreateMatch("b", { id: "l-bike", ownerId: "a", title: "Bicicleta" });

    expect(prismaMock.like.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { likerId: "a", listing: { ownerId: "b" } } })
    );
    expect(prismaMock.match.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { userAId: "a", userBId: "b", listingAId: "l-bike", listingBId: "l-cam" },
      })
    );
    expect(result?.isNew).toBe(true);
  });

  it("notifica a ambos usuarios con los nombres de los artículos", async () => {
    prismaMock.like.findFirst.mockResolvedValue({ listing: { id: "l-cam", title: "Cámara" } });
    prismaMock.match.findUnique.mockResolvedValue(null);
    prismaMock.match.create.mockResolvedValue({ id: "m-new", listingA: bike, listingB: camera });

    await checkAndCreateMatch("b", { id: "l-bike", ownerId: "a", title: "Bicicleta" });

    expect(prismaMock.notification.create).toHaveBeenCalledTimes(2);
    const messages = prismaMock.notification.create.mock.calls.map(([arg]) => arg.data);
    expect(messages).toEqual([
      expect.objectContaining({ userId: "a", type: "MATCH_FOUND", link: "/matches/m-new" }),
      expect.objectContaining({ userId: "b", type: "MATCH_FOUND", link: "/matches/m-new" }),
    ]);
    expect(messages[0].message).toContain('"Bicicleta" ↔ "Cámara"');
    expect(messages[0].message).toContain("con B");
  });
});
