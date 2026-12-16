import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Configuración del destino de las pruebas.
 *
 * BASE_URL apunta al sitio completo (frontend + API en el mismo origen).
 * Sin BASE_URL se levanta el build local (ver webServer en playwright.config.ts).
 */
export const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/**
 * Carpeta donde el servidor local guarda los correos en vez de enviarlos
 * (MAIL_OUTBOX_DIR del backend). Las pruebas leen ahí el enlace de recuperación.
 */
export const MAIL_OUTBOX_DIR = path.resolve(process.env.MAIL_OUTBOX_DIR ?? fileURLToPath(new URL("../reports/mail-outbox", import.meta.url)));

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Solo se crean usuarios y publicaciones contra un servidor local (CI o la
 * máquina del desarrollador). Contra cualquier otro destino (p. ej. producción)
 * se corren únicamente las pruebas etiquetadas @readonly.
 */
export const IS_LOCAL_TARGET = LOCAL_HOSTS.has(new URL(BASE_URL).hostname);
