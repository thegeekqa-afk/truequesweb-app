# Despliegue en Hostinger (Web Apps Hosting, plan Business, desde GitHub)

Guía para desplegar Truequesweb usando el sistema de **Web Apps Hosting** de Hostinger
(detecta el framework automáticamente y hace auto-deploy en cada push a GitHub), con
el repo privado `https://github.com/thegeekqa-afk/truequesweb-app`.

## Arquitectura: todo en una sola Web App

El backend (Next.js) sirve tanto la API (`/api/*`) como el frontend ya compilado
(React/Vite), así que **todo el proyecto se despliega como una única Web App**, en
un solo dominio, sin CORS, sin subdominio aparte y sin segundo deploy.

Cómo funciona: el build de producción compila el frontend (`frontend/dist`), lo
copia dentro de `backend/public/`, y Next.js lo sirve — una ruta catch-all
(`backend/src/app/[[...slug]]/route.ts`) devuelve `index.html` para cualquier ruta
que no sea `/api/*` ni un archivo estático, para que React Router resuelva las rutas
del lado del cliente (ej. `/catalogo/123`) igual al recargar la página.

| Qué | Dónde |
|---|---|
| App completa (frontend + API) | `https://truequesweb.geekqa.net` |
| Base de datos | MySQL de hPanel |

Como todo vive en el mismo dominio, las llamadas del frontend a la API son relativas
(`/api/...`, igual que en desarrollo) — no hace falta `VITE_API_URL`, `CORS_ORIGIN`
ni `PUBLIC_BACKEND_URL` en este modo (el código los sigue soportando por si en el
futuro se separan en dos dominios, pero no son necesarios aquí).

## Requisitos previos

- Plan Hostinger Business con **Web Apps Hosting**.
- Dominio `geekqa.net` agregado en hPanel.
- Repo `thegeekqa-afk/truequesweb-app` (ya existe, con el código subido).

## Paso 1 — Base de datos MySQL

Ya hecho:
- Base: `u785806933_truequeswebdb`
- Usuario: `u785806933_truequesdbuser`
- Host: `localhost` (app y base viven en el mismo servidor)

## Paso 2 — Crear la Web App

hPanel → **Sitios web → Crear sitio web → Web App → Importar repositorio de Git**
(no uses "Avanzado → Git" de un sitio ya creado — ese flujo es para sitios
PHP/estáticos genéricos y no corre `npm`/Next.js, solo clona y publica archivos).

1. Autoriza el acceso a GitHub y elige `thegeekqa-afk/truequesweb-app`, rama `master`.
2. **Root directory**: `.` (la raíz del repo — se necesita acceso tanto a `frontend/` como a `backend/` durante el build).
3. **Framework**: puede que lo detecte como "Next.js" o pida "Other" por ser un monorepo; en ese caso completa los campos siguientes a mano.
4. **Build command**: en algunas cuentas este campo es un dropdown limitado (solo
   `None` / scripts sueltos) y no deja escribir un comando libre. **Elige `None`** —
   no hace falta, el build se dispara solo (ver más abajo).
5. **Entry file / Startup file**: `backend/server.js` (incluido en el repo).
6. **Variables de entorno** (Build and output settings → Add):
   ```
   DATABASE_URL=mysql://u785806933_truequesdbuser:TU_CONTRASEÑA@localhost:3306/u785806933_truequeswebdb
   JWT_SECRET=***REMOVED***
   RUN_BUILD_ON_INSTALL=true
   ```
   (No hace falta `CORS_ORIGIN`, `VITE_API_URL` ni `PUBLIC_BACKEND_URL` en este modo.)
7. **Conectar dominio**: `truequesweb.geekqa.net`.
8. Guarda y despliega. Revisa el log del build.

### Por qué funciona con "Build command: None"

Si el panel no deja escribir un build command libre, el truco es no depender de
ese campo: `npm install` **siempre** se corre (con cualquier opción elegida ahí,
incluso "None"), y npm tiene un hook estándar, `postinstall`, que se dispara
automáticamente después de cada `npm install` sin que el panel tenga que saber
nada de él. El repo ya trae ese hook (`scripts/postinstall.js`): si ve la variable
de entorno `RUN_BUILD_ON_INSTALL=true`, corre el build de producción (frontend +
copiarlo a `backend/public` + `next build`); si no la ve (como en tu máquina en
desarrollo), no hace nada. Por eso esa variable es obligatoria en las variables
de entorno del paso 6 — sin ella, el build nunca corre.

### Migraciones, seed y variables de entorno en el build

En Hostinger las variables de entorno de la Web App **sí** llegan al build. El build
de producción hace: `prisma generate` → `backend/scripts/migrate-and-seed.js`
(`prisma migrate deploy` + seed de ciudades/categorías) → `next build`. Si la
migración o el seed fallan, el build falla y no se publica nada.

Si el build no ve una `DATABASE_URL` `mysql://` real (p. ej. otro hosting que solo
expone variables en runtime), `prisma generate` usa un valor temporal y
`migrate-and-seed.js` se salta con un aviso; en ese caso corre
`npm run db:migrate:deploy -w backend` y `npm run db:seed:prod -w backend` a mano.

Las migraciones **no** corren al arrancar la app: el runtime de hosting compartido
tiene un tope de procesos/hilos y lanzar el CLI de Prisma/tsx en cada arranque lo
agotaba ("OS can't spawn worker thread"). `backend/server.js` solo valida
`DATABASE_URL`, limita el pool de conexiones (`connection_limit=5`) y levanta Next.

## Paso 3 — Auto-deploy

Cada `git push` a `master` dispara un build y deploy automático. No hace falta ningún
GitHub Action ni script manual adicional.

## Paso 4 — SSL

hPanel → **Seguridad → SSL**: activa el certificado gratuito para `truequesweb.geekqa.net`.

## Verificación final

- `https://truequesweb.geekqa.net` carga la app (Home).
- `https://truequesweb.geekqa.net/api/categories` devuelve JSON.
- Navegar a una ruta del cliente y recargar la página (ej. `/catalogo`) debe seguir
  mostrando la app, no un 404 — confirma que el catch-all está sirviendo bien el SPA.
- Registro/login funcionan.
- Crear una publicación con foto: debe cargar desde `https://truequesweb.geekqa.net/uploads/...`.
  Las fotos se guardan fuera del deploy, en `~/truequesweb-uploads` del servidor (o en
  `UPLOADS_DIR` si la defines), para que sobrevivan a cada redeploy; las sirve la ruta
  `backend/src/app/uploads/[...path]`. Haz backup de esa carpeta junto con la base.
- Cada build corre `db:seed:prod` (vía `migrate-and-seed.js`) — solo siembra
  ciudades/categorías (idempotente), nunca crea cuentas. Si quieres datos de ejemplo
  (usuario y publicaciones demo) en este entorno, corre `npm run db:seed` una sola
  vez a mano apuntando a la base de producción y cambia esa contraseña después — es
  pública en el repo (`demo12345`).

## Troubleshooting

- **Build falla en "migrate-and-seed"**: el log muestra el error de Prisma. Revisa
  `DATABASE_URL` (sin comillas, protocolo `mysql://`, host `127.0.0.1`, contraseña
  con caracteres especiales codificados) y que el usuario de MySQL tenga privilegios
  completos sobre esa base. Las migraciones deben usar los nombres de tabla con su
  mayúscula exacta (`Listing`, no `listing`): MySQL en Linux los distingue.
- **La app no arranca y el log dice "DATABASE_URL no está definida o no es una URL
  mysql:// válida"**: revisa la variable en las variables de entorno de la Web App.
- **El log no muestra nada de "RUN_BUILD_ON_INSTALL=true -> corriendo build..."**:
  la variable de entorno no quedó guardada antes del deploy, o el panel corrió
  `npm install` con alguna bandera que salta `postinstall` — revisa que la variable
  esté bien escrita (sin comillas, sin espacios) y vuelve a desplegar.
- **Falla con "tsc: not found", "vite: not found" o "prisma: not found"**: el panel
  instaló solo dependencias de producción (`--omit=dev`), pero el build necesita
  `typescript`, `vite` y `prisma` (son devDependencies). Busca una opción tipo
  "Include dev dependencies" / "Install command" en la configuración de la Web App
  y actívala, o cambia el Install command a `npm install --include=dev` si el
  campo lo permite.
- **La app no arranca aunque el build fue exitoso**: confirma que el Entry file sea
  exactamente `backend/server.js` (ruta relativa a la raíz del repo).
- **`/catalogo` (o cualquier ruta del cliente) da 404 al recargar**: significa que
  `backend/public/index.html` no se copió — revisa que el build command haya corrido
  completo (`npm run build:production` incluye el paso de copiar el frontend) y no
  se haya cortado antes.
- **Imágenes subidas no cargan**: revisa que `backend/public/uploads/` exista y tenga
  permisos de escritura en el servidor.

## Probarlo en local antes de cada deploy importante

```powershell
npm run build:production
cd backend
node server.js
```

Abre `http://localhost:3000` — debe verse igual que en producción (API + frontend
juntos, en el mismo puerto).
