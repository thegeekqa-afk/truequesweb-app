import { randomUUID } from "node:crypto";

/** Sufijo único por ejecución para que las pruebas no choquen entre sí ni con datos previos. */
export const uid = () => randomUUID().slice(0, 8);

export function newUserData(name = "Tester") {
  const id = uid();
  return {
    name: `${name} ${id}`,
    email: `qa+${id}@truequesweb.test`,
    password: `Qa-${randomUUID()}`,
  };
}

export type ListingInput = {
  title: string;
  description: string;
  wantedExchange: string;
  categoryId: string;
  condition?: string;
  country: string;
  cityName: string;
  listingType?: "ITEM" | "SERVICE";
  durationMinutes?: number;
  pointsValue?: number;
  allowPoints?: boolean;
  allowHybrid?: boolean;
  imageUrls: string[];
};

export function listingData(categoryId: string, imageUrl: string, overrides: Partial<ListingInput> = {}): ListingInput {
  return {
    title: `Artículo QA ${uid()}`,
    description: "Publicación creada por las pruebas automatizadas",
    wantedExchange: "Cualquier cosa útil",
    categoryId,
    condition: "GOOD",
    country: "España",
    cityName: "Madrid",
    listingType: "ITEM",
    imageUrls: [imageUrl],
    ...overrides,
  };
}
