import { describe, expect, it } from "vitest";
import { DEFAULT_CO2_ESTIMATE_KG, co2EstimateForCategory } from "@/lib/impact";

describe("co2EstimateForCategory", () => {
  it("usa la estimación de la categoría", () => {
    expect(co2EstimateForCategory("electronica")).toBe(85);
    expect(co2EstimateForCategory("servicios")).toBe(0);
  });

  it("usa el valor por defecto en categorías sin estimación", () => {
    expect(co2EstimateForCategory("videojuegos-consolas")).toBe(DEFAULT_CO2_ESTIMATE_KG);
  });
});
