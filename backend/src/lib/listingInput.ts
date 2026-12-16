import type { ListingCondition } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Países de habla hispana (español oficial). Se guarda el nombre tal cual;
// el frontend tiene la misma lista con el código ISO para la bandera.
export const SPANISH_SPEAKING_COUNTRIES = [
  "Argentina",
  "Bolivia",
  "Chile",
  "Colombia",
  "Costa Rica",
  "Cuba",
  "Ecuador",
  "El Salvador",
  "España",
  "Guatemala",
  "Guinea Ecuatorial",
  "Honduras",
  "México",
  "Nicaragua",
  "Panamá",
  "Paraguay",
  "Perú",
  "Puerto Rico",
  "República Dominicana",
  "Uruguay",
  "Venezuela",
] as const;

export const VALID_CONDITIONS: ListingCondition[] = ["NEW", "LIKE_NEW", "GOOD", "FAIR", "POOR"];

export const MAX_IMAGES = 1;
const UPLOAD_URL_PATTERN = /^\/uploads\/listings\/[A-Za-z0-9-]+\.(jpg|png|webp)$/;

export function isValidCountry(country: unknown): country is string {
  return typeof country === "string" && (SPANISH_SPEAKING_COUNTRIES as readonly string[]).includes(country);
}

export function normalizeCityName(cityName: unknown): string | null {
  if (typeof cityName !== "string") return null;
  const clean = cityName.trim().replace(/\s+/g, " ");
  return clean.length >= 2 && clean.length <= 80 ? clean : null;
}

/** Solo fotos subidas a este mismo sitio (no URLs externas arbitrarias). */
export function isValidUploadUrl(url: unknown): url is string {
  const base = process.env.PUBLIC_BACKEND_URL ?? "";
  if (typeof url !== "string") return false;
  const path = base && url.startsWith(base) ? url.slice(base.length) : url;
  return UPLOAD_URL_PATTERN.test(path);
}

/**
 * Enlaza la ciudad escrita a mano con una ciudad conocida (con coordenadas)
 * si coincide. La comparación la hace MySQL con su collation (ignora
 * mayúsculas y tildes). Si no coincide, queda sin enlace y el filtro por
 * distancia simplemente no la incluye.
 */
export async function resolveKnownCityId(country: string, cityName: string) {
  const city = await prisma.city.findFirst({ where: { country, name: cityName } });
  return city?.id ?? null;
}
