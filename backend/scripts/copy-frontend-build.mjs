// Copia el build del frontend (frontend/dist) a backend/public para que el
// mismo backend de Next.js sirva la SPA en el mismo dominio que la API.
// Se corre como parte de "npm run build:production" en backend/package.json,
// después de compilar el frontend.
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(__dirname, "..", "..", "frontend", "dist");
const dest = path.join(__dirname, "..", "public");

if (!existsSync(src)) {
  console.error(`No se encontró ${src}. Corre "npm run build -w frontend" antes.`);
  process.exit(1);
}

cpSync(src, dest, { recursive: true });
console.log(`Copiado ${src} -> ${dest}`);
