// Estimación ilustrativa (no una medición certificada) de kg de CO2 evitados
// al reutilizar un objeto de esa categoría en vez de comprarlo nuevo.
export const CO2_ESTIMATE_KG_BY_CATEGORY: Record<string, number> = {
  electronica: 85,
  hogar: 20,
  deportes: 15,
  ropa: 10,
  libros: 3,
  juguetes: 6,
  coleccionables: 4,
  servicios: 0,
  otros: 8,
};

export const DEFAULT_CO2_ESTIMATE_KG = 8;

export function co2EstimateForCategory(slug: string) {
  return CO2_ESTIMATE_KG_BY_CATEGORY[slug] ?? DEFAULT_CO2_ESTIMATE_KG;
}
