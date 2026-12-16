// Se corre automáticamente después de "npm install" en la raíz (hook estándar
// de npm, no depende de ningún selector de "build command" del panel de hosting).
// Gateado por RUN_BUILD_ON_INSTALL para que un "npm install" normal en desarrollo
// local NO dispare el build de producción completo.
const { execSync } = require("node:child_process");

if (process.env.RUN_BUILD_ON_INSTALL === "true") {
  console.log("RUN_BUILD_ON_INSTALL=true -> corriendo build de producción (frontend + prisma + backend)...");
  execSync("npm run build:production", { stdio: "inherit" });
} else {
  console.log("RUN_BUILD_ON_INSTALL no está activo -> instalación normal, sin build.");
}
