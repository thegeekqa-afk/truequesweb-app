const MAX_BYTES = 2 * 1024 * 1024;
const MAX_SIDE = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/**
 * Deja la foto lista para subir: si ya es jpg/png/webp y pesa menos de 2MB se
 * usa tal cual; si no, se reduce a 1600px de lado y se convierte a JPEG.
 * Así cualquier foto de celular (3-5MB) pasa sin que el usuario la edite.
 */
export async function prepareImage(file: File): Promise<File> {
  if (ACCEPTED.includes(file.type) && file.size <= MAX_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No se pudo leer la imagen. Usa una foto JPG, PNG o WEBP.");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no pudo procesar la imagen.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.85, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BYTES) {
      const name = file.name.replace(/\.[^.]+$/, "") || "foto";
      return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
    }
  }
  throw new Error("La imagen es demasiado grande incluso comprimida. Prueba con otra foto.");
}
