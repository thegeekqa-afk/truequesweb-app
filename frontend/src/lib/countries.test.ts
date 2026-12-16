import { describe, expect, it } from "vitest";
import { COUNTRIES, countryCode } from "@/lib/countries";

describe("países de habla hispana", () => {
  it("tiene 21 países con códigos ISO únicos", () => {
    expect(COUNTRIES).toHaveLength(21);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(21);
  });

  it("está ordenada alfabéticamente para el desplegable", () => {
    const names = COUNTRIES.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "es")));
  });

  it("traduce nombre a código ISO", () => {
    expect(countryCode("España")).toBe("ES");
    expect(countryCode("República Dominicana")).toBe("DO");
  });

  it.each(["Brasil", "", null, undefined])("devuelve null para %j", (name) => {
    expect(countryCode(name)).toBeNull();
  });
});
