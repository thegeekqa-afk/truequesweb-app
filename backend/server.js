// Entry point que usa el "Node.js App" de hPanel para levantar el backend
// en producción (reemplaza a `next dev`/`next start` con un server a medida
// que respeta el puerto que Hostinger asigna por variable de entorno).
const { createServer } = require("http");
const next = require("next");

const port = process.env.PORT || 3000;
// dir: __dirname para que encuentre .next/ y public/ sin importar desde
// qué carpeta lo invoque el panel de hosting.
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`Truequesweb backend escuchando en el puerto ${port}`);
  });
});
