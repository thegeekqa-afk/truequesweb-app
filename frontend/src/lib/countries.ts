// Países de habla hispana (misma lista que backend/src/lib/listingInput.ts),
// con su código ISO para mostrar la bandera.
export const COUNTRIES = [
  { code: "AR", name: "Argentina" },
  { code: "BO", name: "Bolivia" },
  { code: "CL", name: "Chile" },
  { code: "CO", name: "Colombia" },
  { code: "CR", name: "Costa Rica" },
  { code: "CU", name: "Cuba" },
  { code: "EC", name: "Ecuador" },
  { code: "SV", name: "El Salvador" },
  { code: "ES", name: "España" },
  { code: "GT", name: "Guatemala" },
  { code: "GQ", name: "Guinea Ecuatorial" },
  { code: "HN", name: "Honduras" },
  { code: "MX", name: "México" },
  { code: "NI", name: "Nicaragua" },
  { code: "PA", name: "Panamá" },
  { code: "PY", name: "Paraguay" },
  { code: "PE", name: "Perú" },
  { code: "PR", name: "Puerto Rico" },
  { code: "DO", name: "República Dominicana" },
  { code: "UY", name: "Uruguay" },
  { code: "VE", name: "Venezuela" },
] as const;

export type CountryCode = (typeof COUNTRIES)[number]["code"];

export function countryCode(name: string | null | undefined): CountryCode | null {
  return COUNTRIES.find((c) => c.name === name)?.code ?? null;
}
