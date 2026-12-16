import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Listing, ListingCondition } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Estado del artículo en estrellas: 5 nuevo, 4 casi nuevo, 3 bueno,
// 2 aceptable, 1 malo.
export const CONDITION_LABELS: Record<ListingCondition, string> = {
  NEW: "Nuevo",
  LIKE_NEW: "Casi nuevo",
  GOOD: "Bueno",
  FAIR: "Aceptable",
  POOR: "Malo",
};

export const CONDITION_STARS: Record<ListingCondition, number> = {
  NEW: 5,
  LIKE_NEW: 4,
  GOOD: 3,
  FAIR: 2,
  POOR: 1,
};

export const CONDITION_BY_STARS: Record<number, ListingCondition> = {
  5: "NEW",
  4: "LIKE_NEW",
  3: "GOOD",
  2: "FAIR",
  1: "POOR",
};

/** Ciudad y país de una publicación (texto libre, o la ciudad enlazada en datos viejos). */
export function listingPlace(listing: Pick<Listing, "cityName" | "country" | "city">) {
  return {
    city: listing.cityName || listing.city?.name || "",
    country: listing.country || listing.city?.country || "",
  };
}

/**
 * Fecha y hora de publicación en formato corto en español, p. ej.
 * "16 dic 2026, 10:35". Usa la zona horaria del navegador salvo que se indique.
 */
export function formatPublishedAt(iso: string, timeZone?: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(date);
}
