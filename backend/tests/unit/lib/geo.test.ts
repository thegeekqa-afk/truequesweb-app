import { describe, expect, it } from "vitest";
import { haversineDistanceKm } from "@/lib/geo";

const madrid = { latitude: 40.4168, longitude: -3.7038 };
const barcelona = { latitude: 41.3851, longitude: 2.1734 };
const bogota = { latitude: 4.711, longitude: -74.0721 };

describe("haversineDistanceKm", () => {
  it("devuelve 0 para el mismo punto", () => {
    expect(haversineDistanceKm(madrid, madrid)).toBe(0);
  });

  it("calcula Madrid-Barcelona (~505 km)", () => {
    expect(haversineDistanceKm(madrid, barcelona)).toBeCloseTo(505, -1);
  });

  it("es simétrica", () => {
    expect(haversineDistanceKm(madrid, bogota)).toBeCloseTo(haversineDistanceKm(bogota, madrid), 6);
  });

  it("calcula distancias intercontinentales (Madrid-Bogotá ~8.000 km)", () => {
    const km = haversineDistanceKm(madrid, bogota);
    expect(km).toBeGreaterThan(7900);
    expect(km).toBeLessThan(8100);
  });
});
