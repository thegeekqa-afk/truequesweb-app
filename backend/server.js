// Entry point que usa el "Node.js App" de hPanel para levantar el backend
// en producción (reemplaza a `next dev`/`next start` con un server a medida
// que respeta el puerto que Hostinger asigna por variable de entorno).
const { execSync } = require("node:child_process");
const { createServer } = require("http");
const next = require("next");
const { loadEnvConfig } = require("@next/env");

// Carga .env/.env.production igual que lo hace "next dev"/"next build", pero
// un custom server no lo hace solo: hace falta cargarlo explícitamente ANTES
// de leer process.env más abajo. Si la variable ya viene del sistema (como en
// Hostinger), esto no la pisa.
loadEnvConfig(__dirname);

const port = process.env.PORT || 3000;

// Migrar y sembrar datos de referencia AQUÍ (al arrancar), no durante el build:
// en algunos hostings las variables de entorno reales (DATABASE_URL, etc.) solo
// están disponibles cuando la app ya corre, no durante "npm install"/build.
// Ambos pasos son idempotentes: seguro correrlos en cada arranque.
if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith("mysql://")) {
  console.error(
    "DATABASE_URL no está definida o no es una URL mysql:// válida. " +
      "Revisa las variables de entorno de la Web App en hPanel."
  );
  process.exit(1);
}

try {
  console.log("Aplicando migraciones de Prisma...");
  execSync("npx prisma migrate deploy", { stdio: "inherit", cwd: __dirname });

  console.log("Sembrando datos de referencia (ciudades/categorías)...");
  execSync("npx tsx prisma/seed-production.ts", { stdio: "inherit", cwd: __dirname });
} catch (err) {
  console.error("Falló la migración/seed al arrancar:", err.message);
  process.exit(1);
}

// dir: __dirname para que encuentre .next/ y public/ sin importar desde
// qué carpeta lo invoque el panel de hosting.
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`Truequesweb backend escuchando en el puerto ${port}`);
  });
});
