import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPrismaMock, type PrismaMock } from "../../helpers/prismaMock";

const prismaMock: PrismaMock = createPrismaMock();
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

const {
  MAX_IMAGES,
  SPANISH_SPEAKING_COUNTRIES,
  VALID_CONDITIONS,
  isValidCountry,
  isValidUploadUrl,
  normalizeCityName,
  resolveKnownCityId,
} = await import("@/lib/listingInput");

describe("reglas de publicación", () => {
  it("permite exactamente una foto", () => {
    expect(MAX_IMAGES).toBe(1);
  });

  it("acepta los 5 niveles de estado (1 a 5 estrellas)", () => {
    expect(VALID_CONDITIONS).toEqual(["NEW", "LIKE_NEW", "GOOD", "FAIR", "POOR"]);
  });

  it("incluye los 21 países de habla hispana", () => {
    expect(SPANISH_SPEAKING_COUNTRIES).toHaveLength(21);
  });
});

describe("isValidCountry", () => {
  it.each(["España", "México", "Guinea Ecuatorial", "Puerto Rico"])("acepta %s", (c) => {
    expect(isValidCountry(c)).toBe(true);
  });

  it.each(["Brasil", "Mexico", "españa", "", null, 42])("rechaza %j", (c) => {
    expect(isValidCountry(c)).toBe(false);
  });
});

describe("normalizeCityName", () => {
  it("recorta y colapsa espacios", () => {
    expect(normalizeCityName("  San   José  ")).toBe("San José");
  });

  it.each(["", " ", "a", "x".repeat(81), null, undefined, 3])("rechaza %j", (v) => {
    expect(normalizeCityName(v)).toBeNull();
  });

  it("acepta los límites de 2 y 80 caracteres", () => {
    expect(normalizeCityName("Ab")).toBe("Ab");
    expect(normalizeCityName("x".repeat(80))).toHaveLength(80);
  });
});

describe("isValidUploadUrl", () => {
  it.each([
    "/uploads/listings/5a3c07c0-719e-4742-ba4a-23c52686d417.jpg",
    "/uploads/listings/abc-123.png",
    "/uploads/listings/abc.webp",
  ])("acepta fotos subidas al sitio: %s", (url) => {
    expect(isValidUploadUrl(url)).toBe(true);
  });

  it.each([
    "https://evil.example/x.png",
    "/uploads/listings/../../etc/passwd",
    "/uploads/listings/abc.gif",
    "/uploads/listings/abc.html",
    "/uploads/other/abc.png",
    "",
    null,
  ])("rechaza %j", (url) => {
    expect(isValidUploadUrl(url)).toBe(false);
  });

  it("acepta URL absolutas del propio backend cuando PUBLIC_BACKEND_URL está definido", () => {
    vi.stubEnv("PUBLIC_BACKEND_URL", "https://api.example.test");
    expect(isValidUploadUrl("https://api.example.test/uploads/listings/a.jpg")).toBe(true);
    expect(isValidUploadUrl("https://otra.example/uploads/listings/a.jpg")).toBe(false);
    vi.unstubAllEnvs();
  });
});

describe("resolveKnownCityId", () => {
  beforeEach(() => prismaMock.city.findFirst.mockReset());

  it("devuelve el id de la ciudad conocida que coincide", async () => {
    prismaMock.city.findFirst.mockResolvedValue({ id: "city-medellin" });
    await expect(resolveKnownCityId("Colombia", "Medellin")).resolves.toBe("city-medellin");
    expect(prismaMock.city.findFirst).toHaveBeenCalledWith({
      where: { country: "Colombia", name: "Medellin" },
    });
  });

  it("devuelve null si la ciudad no es conocida", async () => {
    prismaMock.city.findFirst.mockResolvedValue(null);
    await expect(resolveKnownCityId("Colombia", "Envigado")).resolves.toBeNull();
  });
});
