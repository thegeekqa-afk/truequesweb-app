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
4. **Build command**:
   ```
   npm install && npm run build:production
   ```
5. **Output / Entry file**: fija el **Entry file / Startup file** a `backend/server.js` (incluido en el repo, ya preparado para esto).
6. **Variables de entorno** (Build and output settings → Add):
   ```
   DATABASE_URL=mysql://u785806933_truequesdbuser:TU_CONTRASEÑA@localhost:3306/u785806933_truequeswebdb
   JWT_SECRET=***REMOVED***
   ```
   (No hace falta `CORS_ORIGIN`, `VITE_API_URL` ni `PUBLIC_BACKEND_URL` en este modo.)
7. **Conectar dominio**: `truequesweb.geekqa.net`.
8. Guarda y despliega. Revisa el log del build.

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
- `npm run build:production` corre `db:seed:prod` en cada deploy — solo siembra
  ciudades/categorías (idempotente), nunca crea cuentas. Si quieres datos de ejemplo
  (usuario y publicaciones demo) en este entorno, corre `npm run db:seed` una sola
  vez a mano apuntando a la base de producción y cambia esa contraseña después — es
  pública en el repo (`demo12345`).

## Troubleshooting

- **Build falla**: revisa el log — causa típica: `DATABASE_URL` mal copiada, o el
  usuario de MySQL sin privilegios completos sobre esa base.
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
