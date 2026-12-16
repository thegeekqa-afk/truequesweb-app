import os from "node:os";
import path from "node:path";

// Dónde se guardan las fotos subidas.
//
// En producción NO puede ser backend/public: Next.js solo sirve los archivos
// que había en public/ al momento del build, y además en Hostinger cada deploy
// crea una carpeta de versión nueva, así que lo guardado ahí se pierde. Por eso
// se usa una carpeta fuera del deploy (el home de la cuenta) y la ruta
// app/uploads/[...path] las sirve. Se puede fijar otra con UPLOADS_DIR.
export const UPLOADS_ROOT =
  process.env.UPLOADS_DIR ||
  (process.env.NODE_ENV === "production"
    ? path.join(os.homedir(), "truequesweb-uploads")
    : path.join(process.cwd(), "public", "uploads"));

export const LISTING_UPLOADS_DIR = path.join(UPLOADS_ROOT, "listings");

// Único set de tipos permitidos: la extensión sale del MIME, nunca del nombre
// que manda el cliente (evita guardar/servir .html, .svg, etc.).
export const IMAGE_EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};
