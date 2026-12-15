import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CONDITION_LABELS: Record<string, string> = {
  NEW: "Nuevo",
  LIKE_NEW: "Buen estado",
  GOOD: "Como nuevo",
  FAIR: "Estado aceptable",
};
