# Despliegue en Hostinger (Web Apps Hosting, plan Business, desde GitHub)

Guía para desplegar Truequesweb usando el sistema de **Web Apps Hosting** de Hostinger
(detecta el framework automáticamente y hace auto-deploy en cada push a GitHub), con
el repo privado `https://github.com/thegeekqa-afk/truequesweb-app`.

## Arquitectura

Hostinger exige **una "Web App" por sitio/dominio**, cada una apuntando a una carpeta
(`Root directory`) del repo. Como este es un monorepo con `frontend/` y `backend/`
separados, se crean **dos Web Apps independientes** desde el mismo repositorio:

| Parte | Root directory | Framework detectado | Dominio |
|---|---|---|---|
| Frontend (Vite + React) | `frontend` | Vite | `https://truequesweb.geekqa.net` |
| Backend (API Next.js) | `backend` | Next.js | `https://api.truequesweb.geekqa.net` (subdominio) |

La base de datos sigue siendo un MySQL normal de hPanel (esto no cambió).

Como quedan en dominios distintos, el frontend llama a la API por **URL absoluta**
(`VITE_API_URL`) y el backend solo acepta peticiones de ese origen (`CORS_ORIGIN`) —
ya soportado en el código (`backend/next.config.mjs`, `frontend/src/lib/apiClient.ts`).

## Requisitos previos

- Plan Hostinger Business con **Web Apps Hosting** habilitado (lo que ya tienes).
- El dominio `geekqa.net` agregado en hPanel.
- Repo `thegeekqa-afk/truequesweb-app` (ya existe, con el código subido).

## Paso 1 — Base de datos MySQL

hPanel → **Bases de datos → Bases de datos MySQL**:
1. Crea una base (anota el nombre completo, suele llevar prefijo tipo `u123456789_`).
2. Crea un usuario con todos los privilegios sobre esa base.
3. Anota el **host** que muestre el panel (normalmente `localhost`).

## Paso 2 — Subdominio para la API

Antes de crear la Web App del backend, crea el subdominio como su propio sitio:
hPanel → **Dominios → Subdominios** → crea `api.truequesweb.geekqa.net`. (Hostinger
requiere que un subdominio exista como sitio propio antes de enlazarle una Web App,
no se puede apuntar a una subcarpeta.)

## Paso 3 — Web App del backend (API)

hPanel → **Sitios web → Crear sitio → Web App → Importar repositorio de Git**:
1. Autoriza el acceso a GitHub y elige `thegeekqa-afk/truequesweb-app`, rama `master`.
2. **Root directory**: `backend`.
3. **Framework**: debería detectar `Next.js` solo. Si no, selecciónalo a mano.
4. **Build command** — reemplázalo por esta cadena completa (hace falta correr Prisma antes del build):
   ```
   npm install && npx prisma generate && npx prisma migrate deploy && npm run db:seed:prod && npm run build
   ```
5. **Entry file / start command**: deja el que Next.js detecte por defecto. Si el panel
   pide un archivo de entrada manual (puede pasar porque este backend es solo API, sin
   páginas), usa `server.js` — ya está incluido en el repo para ese caso.
6. **Variables de entorno** (sección "Build and output settings" → Add): copia los
   valores de `backend/.env.production.example` con datos reales:
   - `DATABASE_URL` (del paso 1)
   - `JWT_SECRET` (genera uno nuevo, distinto al de desarrollo)
   - `CORS_ORIGIN=https://truequesweb.geekqa.net`
   - `PUBLIC_BACKEND_URL=https://api.truequesweb.geekqa.net`
7. **Conectar dominio**: `api.truequesweb.geekqa.net` (el subdominio del paso 2).
8. Guarda y despliega. Revisa el log de build.

`npm run db:seed:prod` solo siembra ciudades/categorías (idempotente, seguro en cada
deploy) — nunca crea cuentas, a diferencia de `npm run db:seed` que es solo para desarrollo.

## Paso 4 — Web App del frontend

Repite el asistente, esta vez:
1. Mismo repositorio, misma rama.
2. **Root directory**: `frontend`.
3. **Framework**: `Vite` (autodetectado).
4. **Build command**: el que proponga por defecto (`npm install && npm run build`) está bien.
5. **Output directory**: `dist` (autodetectado).
6. **Variables de entorno**: agrega `VITE_API_URL=https://api.truequesweb.geekqa.net/api`.
   Importante: por ser una variable `VITE_*`, se incorpora en el build — si la cambias
   después hace falta un redeploy, no solo reiniciar.
7. **Conectar dominio**: `truequesweb.geekqa.net`.
8. Guarda y despliega.

## Paso 5 — Auto-deploy

A partir de aquí, **cada `git push` a `master` dispara un build y deploy automático**
en ambas Web Apps (Hostinger detecta qué cambió). No hace falta ningún paso manual
adicional ni GitHub Actions.

## Paso 6 — SSL

hPanel → **Seguridad → SSL**: activa el certificado gratuito para `truequesweb.geekqa.net`
y para `api.truequesweb.geekqa.net`. Se renueva solo.

## Verificación final

- `https://truequesweb.geekqa.net` carga la app.
- `https://api.truequesweb.geekqa.net/api/categories` devuelve JSON (no HTML de error).
- Registro/login funcionan — si fallan por CORS, revisa que `CORS_ORIGIN` sea exactamente
  `https://truequesweb.geekqa.net` (sin barra final) y que `VITE_API_URL` apunte al dominio
  correcto con `/api` al final.
- Crear una publicación con foto: la imagen debe cargar desde `https://api.truequesweb.geekqa.net/uploads/...`.
- Si quieres datos de ejemplo (usuario y publicaciones demo) en este entorno, corre
  `npm run db:seed` una sola vez a mano desde tu máquina apuntando a la base de producción
  y cambia esa contraseña después — es pública en el repo (`demo12345`).

## Troubleshooting

- **Build falla en el backend**: revisa el log — la causa más común es `DATABASE_URL`
  mal copiada o el usuario de MySQL sin privilegios sobre esa base.
- **CORS bloqueado en el navegador**: `CORS_ORIGIN` debe ser el origen exacto del
  frontend (protocolo + dominio, sin ruta ni barra final).
- **Las imágenes no cargan**: falta `PUBLIC_BACKEND_URL` en las variables del backend,
  o no coincide con el dominio real de la API.
- **El backend no arranca aunque el build es exitoso**: prueba fijando el "Entry file"
  manualmente a `server.js` en la configuración de la Web App.
