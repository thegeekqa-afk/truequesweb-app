/** Máximo de publicaciones sugeridas al escribir un deseo. */
export const MAX_SUGGESTIONS = 8;

/**
 * Palabras clave de la búsqueda: en minúsculas, sin repetir y de al menos 2
 * letras. Una publicación coincide si contiene todas (en título o descripción).
 */
export function keywords(q: string | null | undefined) {
  const words = (q ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);
  return Array.from(new Set(words)).slice(0, 5);
}
