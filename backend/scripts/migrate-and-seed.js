// Corre "prisma migrate deploy" + el seed de datos de referencia durante el
// BUILD (no al arrancar la app). En Hostinger el build sí recibe las variables
// de entorno reales, y el runtime de hosting compartido tiene un tope de
// procesos/hilos: lanzar el CLI de Prisma, su schema-engine, tsx/esbuild y el
// query engine en cada arranque lo agotaba ("OS can't spawn worker thread")
// y dejaba la app en un loop de reinicios.
//
// Si en el build no hay una DATABASE_URL real (p. ej. desarrollo local sin
// .env, u hostings que solo exponen variables en runtime), se salta con aviso.
// Si hay una y la migración o el seed fallan, el build falla: mejor no
// publicar una versión que no coincide con el esquema de la base.
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { loadEnvConfig } = require("@next/env");

const backendDir = path.join(__dirname, "..");
loadEnvConfig(backendDir);

const url = process.env.DATABASE_URL;
if (!url || !url.startsWith("mysql://") || url.includes("build_placeholder")) {
  console.log(
    "migrate-and-seed: no hay DATABASE_URL mysql:// real en el build -> " +
      "se omiten migraciones y seed (corre `npm run db:migrate:deploy` y " +
      "`npm run db:seed:prod` contra la base cuando esté disponible)."
  );
  process.exit(0);
}

// Hosting compartido limita las conexiones MySQL por usuario.
if (!/[?&]connection_limit=/.test(url)) {
  process.env.DATABASE_URL = `${url}${url.includes("?") ? "&" : "?"}connection_limit=5`;
}

function run(label, cliPath, args, { allowFail = false } = {}) {
  console.log(`migrate-and-seed: ${label}`);
  const result = spawnSync(process.execPath, [cliPath, ...args], {
    cwd: backendDir,
    env: process.env,
    stdio: "inherit",
  });
  if (result.error || result.status !== 0) {
    if (allowFail) return;
    console.error(
      `migrate-and-seed: falló (${label}):`,
      result.error ? result.error.message : `código de salida ${result.status}`
    );
    process.exit(1);
  }
}

const prismaCli = path.join(path.dirname(require.resolve("prisma/package.json")), "build/index.js");
const tsxCli = require.resolve("tsx/cli");

// Recuperación puntual: esta migración tenía nombres de tabla en minúsculas
// (`listing`, `offer`, `user`). En MySQL de Windows da igual, pero en Linux
// falló en su primera sentencia (no aplicó nada) y Prisma la dejó marcada como
// fallida (P3009). Ya está corregida; esto la marca "rolled back" para que se
// vuelva a aplicar. Si no está fallida, Prisma lo rechaza (P3012) y se ignora.
// Se puede borrar una vez aplicada en producción.
run(
  "revisando migración fallida previa (20261215205949)",
  prismaCli,
  ["migrate", "resolve", "--rolled-back", "20261215205949_points_hybrid_services_geo_social"],
  { allowFail: true }
);
run("aplicando migraciones", prismaCli, ["migrate", "deploy"]);
run("sembrando datos de referencia", tsxCli, ["prisma/seed-production.ts"]);
