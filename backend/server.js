// Entry point que usa el "Node.js App" de hPanel para levantar el backend
// en producción (reemplaza a `next dev`/`next start` con un server a medida
// que respeta el puerto que Hostinger asigna por variable de entorno).
//
// Las migraciones y el seed NO corren aquí: corren durante el build
// (scripts/migrate-and-seed.js). El runtime de hosting compartido tiene un
// tope de procesos/hilos y lanzar el CLI de Prisma/tsx en cada arranque lo
// agotaba, dejando la app en un loop de reinicios.
const { createServer } = require("http");
const next = require("next");
const { loadEnvConfig } = require("@next/env");

// El panel puede arrancar este archivo desde otra carpeta (p. ej. la raíz del
// repo). Las rutas usan process.cwd() para public/index.html (catch-all del
// SPA) y public/uploads, así que se fija el cwd a backend/ antes de nada.
process.chdir(__dirname);

// Carga .env/.env.production igual que lo hace "next dev"/"next build", pero
// un custom server no lo hace solo: hace falta cargarlo explícitamente ANTES
// de leer process.env más abajo. Si la variable ya viene del sistema (como en
// Hostinger), esto no la pisa.
loadEnvConfig(__dirname);

const port = process.env.PORT || 3000;

if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith("mysql://")) {
  console.error(
    "DATABASE_URL no está definida o no es una URL mysql:// válida. " +
      "Revisa las variables de entorno de la Web App en hPanel."
  );
  process.exit(1);
}

// Hosting compartido limita las conexiones MySQL por usuario; el pool por
// defecto de Prisma (núcleos*2+1) puede pasarse y las conexiones extra se
// rechazan ("Can't reach database server"). Se fija un tope si la URL no trae uno.
if (!/[?&]connection_limit=/.test(process.env.DATABASE_URL)) {
  const sep = process.env.DATABASE_URL.includes("?") ? "&" : "?";
  process.env.DATABASE_URL += `${sep}connection_limit=5`;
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
