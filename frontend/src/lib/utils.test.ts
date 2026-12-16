import { describe, expect, it } from "vitest";
import { CONDITION_BY_STARS, CONDITION_LABELS, CONDITION_STARS, cn, formatPublishedAt, listingPlace } from "@/lib/utils";
import type { ListingCondition } from "@/types";

describe("escala de estado en estrellas", () => {
  it.each([
    ["NEW", 5, "Nuevo"],
    ["LIKE_NEW", 4, "Casi nuevo"],
    ["GOOD", 3, "Bueno"],
    ["FAIR", 2, "Aceptable"],
    ["POOR", 1, "Malo"],
  ] as [ListingCondition, number, string][])("%s = %i estrellas (%s)", (condition, stars, label) => {
    expect(CONDITION_STARS[condition]).toBe(stars);
    expect(CONDITION_BY_STARS[stars]).toBe(condition);
    expect(CONDITION_LABELS[condition]).toBe(label);
  });
});

describe("listingPlace", () => {
  it("prefiere la ciudad y el país escritos por el usuario", () => {
    expect(
      listingPlace({ cityName: "Envigado", country: "Colombia", city: null })
    ).toEqual({ city: "Envigado", country: "Colombia" });
  });

  it("usa la ciudad enlazada en datos antiguos sin texto libre", () => {
    expect(
      listingPlace({
        cityName: "",
        country: "",
        city: { id: "c", name: "Madrid", country: "España", latitude: 0, longitude: 0 },
      })
    ).toEqual({ city: "Madrid", country: "España" });
  });

  it("devuelve cadenas vacías si no hay datos", () => {
    expect(listingPlace({ cityName: "", country: "", city: null })).toEqual({ city: "", country: "" });
  });
});

describe("cn", () => {
  it("combina clases y resuelve conflictos de Tailwind", () => {
    expect(cn("p-2", false && "hidden", "p-4")).toBe("p-4");
  });
});

describe("formatPublishedAt", () => {
  it("muestra fecha corta y hora de 24h en español", () => {
    expect(formatPublishedAt("2026-12-16T22:05:00.000Z", "UTC")).toBe("16 dic 2026, 22:05");
  });

  it("convierte a la zona horaria indicada", () => {
    // 22:05 UTC = 17:05 en Bogotá (UTC-5)
    expect(formatPublishedAt("2026-12-16T22:05:00.000Z", "America/Bogota")).toBe("16 dic 2026, 17:05");
  });

  it("devuelve cadena vacía con una fecha inválida", () => {
    expect(formatPublishedAt("no-es-fecha")).toBe("");
  });
});
