// Entry point que usa el "Node.js App" de hPanel para levantar el backend
// en producción (reemplaza a `next dev`/`next start` con un server a medida
// que respeta el puerto que Hostinger asigna por variable de entorno).
const { spawnSync } = require("node:child_process");
const path = require("node:path");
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

// Hosting compartido limita las conexiones MySQL por usuario; el pool por
// defecto de Prisma (núcleos*2+1) puede pasarse y las conexiones extra se
// rechazan ("Can't reach database server"). Se fija un tope si la URL no trae
// uno. Aplica al seed (proceso hijo, hereda env) y a la app Next.js.
if (!/[?&]connection_limit=/.test(process.env.DATABASE_URL)) {
  const sep = process.env.DATABASE_URL.includes("?") ? "&" : "?";
  process.env.DATABASE_URL += `${sep}connection_limit=5`;
}

// Se llama a los CLIs con el mismo binario de node que corre este server (no
// con "npx"): en el runtime de Hostinger "npx" puede no estar en el PATH. La
// salida se reenvía por console.* para que aparezca en los logs del panel
// (que ignora lo escrito directo a stdout/stderr por procesos hijos).
function runNodeCli(label, cliPath, args, { allowFail = false } = {}) {
  console.log(label);
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: __dirname,
    env: process.env,
    encoding: "utf8",
  });
  for (const line of `${result.stdout || ""}`.split("\n").filter(Boolean)) console.log(line);
  for (const line of `${result.stderr || ""}`.split("\n").filter(Boolean)) console.error(line);
  if (result.error || result.status !== 0) {
    if (allowFail) return false;
    console.error(
      `Falló al arrancar (${label}):`,
      result.error ? result.error.message : `código de salida ${result.status}`
    );
    process.exit(1);
  }
  return true;
}

const prismaCli = path.join(path.dirname(require.resolve("prisma/package.json")), "build/index.js");
const tsxCli = require.resolve("tsx/cli");

// Recuperación puntual: esta migración tenía nombres de tabla en minúsculas
// (`listing`, `offer`, `user`). En MySQL de Windows da igual, pero en Linux
// (Hostinger) los nombres distinguen mayúsculas y falló en su PRIMERA sentencia,
// así que no llegó a aplicar nada. Prisma la dejó marcada como fallida (P3009)
// y no reintenta. Ya está corregida; esto la marca como "rolled back" para que
// "migrate deploy" la vuelva a aplicar. Si no está en estado fallido (caso
// normal), Prisma lo rechaza y lo ignoramos. Se puede borrar una vez aplicada.
runNodeCli(
  "Revisando migración fallida previa (20261215205949)...",
  prismaCli,
  ["migrate", "resolve", "--rolled-back", "20261215205949_points_hybrid_services_geo_social"],
  { allowFail: true }
);

runNodeCli("Aplicando migraciones de Prisma...", prismaCli, ["migrate", "deploy"]);
runNodeCli("Sembrando datos de referencia (ciudades/categorías)...", tsxCli, [
  "prisma/seed-production.ts",
]);

// dir: __dirname para que encuentre .next/ y public/ sin importar desde
// qué carpeta lo invoque el panel de hosting.
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`Truequesweb backend escuchando en el puerto ${port}`);
  });
});
