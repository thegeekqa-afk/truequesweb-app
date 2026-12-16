// prisma generate solo lee el schema y genera tipos/el cliente — no se conecta
// a ninguna base. Pero valida igual que DATABASE_URL tenga el formato
// "mysql://..." aunque sea falso. En algunos hostings las variables de entorno
// reales solo están disponibles cuando la app ya corre, no durante "npm install"
// (que es cuando este script se ejecuta, vía postinstall). Por eso, si en este
// momento no hay una DATABASE_URL válida, usamos una de mentira SOLO para que
// "generate" no falle — las migraciones/seed reales corren después, al arrancar
// server.js, con las variables reales del entorno en ejecución.
const { execSync } = require("node:child_process");

if (!process.env.DATABASE_URL || !process.env.DATABASE_URL.startsWith("mysql://")) {
  console.log(
    "DATABASE_URL no es una URL mysql:// válida en este momento del build " +
      "(normal si el hosting solo expone las variables reales en runtime). " +
      "Usando un valor temporal solo para generar el cliente de Prisma."
  );
  process.env.DATABASE_URL = "mysql://build:build@localhost:3306/build_placeholder";
}

execSync("npx prisma generate", { stdio: "inherit" });
