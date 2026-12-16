# Truequesweb

[![CI](https://github.com/thegeekqa-afk/truequesweb-app/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/thegeekqa-afk/truequesweb-app/actions/workflows/ci.yml)

Marketplace de trueques entre personas: publicas lo que ya no usas y lo cambias por otra cosa o por puntos.

Está en producción en **https://truequesweb.geekqa.net** y se usa como sitio de práctica en cursos de QA.

## Funcionalidades

- **Cuenta:** registro con país y ciudad, inicio de sesión y recuperación de contraseña por correo (enlace de un solo uso).
- **Portada y catálogo:** las publicaciones más recientes con contador y paginador. Búsqueda, filtros por tipo y categoría, y un filtro «Cerca de mí» por radio en km.
- **Publicar:** objetos (con estado de 1 a 5 estrellas) o servicios (banco de tiempo).
  - Lleva una foto, el país y la ciudad.
  - La descripción es opcional.
  - El dueño elige si acepta trueque directo, canje con puntos o los dos.
- **Propuestas:** trueque directo (un mensaje y, si se quiere, una publicación propia a cambio) o canje con puntos.
  - Al aceptar, se abre un chat en Matches.
  - Cada parte gana 10 puntos.
  - En un canje, los puntos pasan del comprador al dueño.
- **Descubrir:** tarjetas para deslizar con publicaciones del país del usuario. Un «me gusta» mutuo genera un match y abre el chat.
- **Mis deseos:**
  - Lista de lo que buscas, con sugerencias de publicaciones de tu ciudad mientras escribes.
  - Sección «Artículos que me gustaron».
- **Notificaciones (campanita):** matches, mensajes de chat y propuestas recibidas, aceptadas o rechazadas.
- **Perfil:** resumen, mis datos, mis publicaciones (editar o borrar), propuestas recibidas y enviadas, historial de puntos e impacto ambiental estimado.

## Tecnología

| Parte | Stack |
|---|---|
| Frontend (`frontend/`) | React 19, Vite, TypeScript, Tailwind, framer-motion, React Router 7 |
| Backend (`backend/`) | Next.js 15 (solo route handlers `/api/*`), Prisma 6, MySQL 8, JWT, nodemailer |
| Pruebas | Vitest + Testing Library (unitarias) y Playwright (API y UI) |
| CI | GitHub Actions: solo corre lo que el cambio afecta, más un smoke contra producción |

En producción, Next.js sirve la API y también el frontend compilado. Todo queda en un solo dominio y un solo proceso. Ver [DEPLOYMENT.md](./DEPLOYMENT.md).

## Estructura

```
frontend/         SPA en React (páginas en src/pages, componentes en src/components)
backend/          API en Next.js
  src/app/api/    una carpeta por ruta (route.ts)
  src/lib/        lógica compartida: auth, puntos, trueques, matches, notificaciones, correo
  prisma/         schema, migraciones y datos de referencia (ciudades y categorías)
  server.js       servidor de producción (API + frontend compilado)
tests/            pruebas de API y de UI con Playwright (paquete aparte)
scripts/          MySQL local en Windows y hook de build para el hosting
docs/API.md       referencia de la API
.github/workflows CI por áreas y smoke de producción
```

## Instalación local

### Requisitos

- **Node.js 20 o superior** (probado con 22) y npm.
- **MySQL 8**. Cualquiera de estas opciones sirve:
  - **Windows con el script del repo:** instala MySQL Server con `winget install Oracle.MySQL`. Luego `npm run db:start` lo arranca como proceso con los datos en `.mysql/data`. La primera vez inicializa la carpeta con el usuario `root` sin contraseña; solo escucha en `127.0.0.1`.
    - Si MySQL no está en `C:\Program Files\MySQL\MySQL Server *`, define `MYSQL_HOME` con su carpeta.
  - **Docker (cualquier sistema):**
    ```bash
    docker run -d --name truequesweb-mysql -p 3306:3306 -e MYSQL_ALLOW_EMPTY_PASSWORD=yes mysql:8.4
    ```
  - **Un MySQL que ya tengas instalado:** usa tu propio usuario y contraseña en `DATABASE_URL`.

### Pasos

```bash
git clone https://github.com/thegeekqa-afk/truequesweb-app.git
cd truequesweb-app
npm install
```

1. **Arranca MySQL** (en Windows con el script; con Docker ya quedó corriendo):

   ```powershell
   npm run db:start
   ```

2. **Configura las variables de entorno.** Copia `backend/.env.example` a `backend/.env`.
   - Con el MySQL del script o con Docker, `DATABASE_URL` ya sirve como está (`root` sin contraseña).
   - Cambia `JWT_SECRET` por un valor aleatorio:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Crea la base y carga los datos de ejemplo.** Prisma crea la base si no existe. El seed agrega ciudades, categorías y un usuario demo con publicaciones.

   ```bash
   npm run db:migrate -w backend
   npm run db:seed -w backend
   ```

4. **Levanta el frontend y el backend:**

   ```bash
   npm run dev
   ```

   Abre **http://localhost:5173**. Vite redirige `/api` y `/uploads` a la API en `http://localhost:3000`.

   **Usuario demo:** `demo@truequesweb.com` / `demo12345`.

Para detener el MySQL del script: `npm run db:stop`.

### Probar el build de producción en local

```bash
npm run build
node backend/server.js
```

Abre **http://localhost:3000**: la API y el frontend quedan juntos en el mismo puerto, igual que en producción.

Este build también aplica las migraciones y siembra los datos de referencia contra la `DATABASE_URL` de `backend/.env`.

### Correos en local

No hace falta un servidor de correo. Con `MAIL_OUTBOX_DIR` definido (viene en `.env.example`), los correos de recuperación de contraseña se guardan como JSON en `backend/.mail-outbox/`. Para enviarlos de verdad, define las variables `SMTP_*`.

## Variables de entorno (backend)

| Variable | Obligatoria | Para qué |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión MySQL, por ejemplo `mysql://root@127.0.0.1:3306/truequesweb_dev`. En producción se le agrega `connection_limit=5` si no lo trae. |
| `JWT_SECRET` | Sí | Firma de los tokens de sesión. Debe ser largo, aleatorio y distinto en cada entorno. |
| `APP_URL` | Para recuperar contraseña | URL pública del sitio, sin barra final. Se usa para armar el enlace del correo. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Para enviar correos | Servidor SMTP. `SMTP_SECURE` es opcional; por defecto vale `true` si el puerto es 465. |
| `MAIL_OUTBOX_DIR` | No | Si no hay SMTP, los correos se guardan como JSON en esta carpeta (desarrollo y pruebas). |
| `UPLOADS_DIR` | No | Carpeta de las fotos subidas. Por defecto es `~/truequesweb-uploads` en producción y `backend/public/uploads` en desarrollo. |
| `PORT` | No | Puerto de `server.js` (por defecto 3000). |
| `RUN_BUILD_ON_INSTALL` | Solo en el hosting | Con `true`, `npm install` corre el build de producción. Ver DEPLOYMENT.md. |
| `CORS_ORIGIN`, `PUBLIC_BACKEND_URL` | No | Solo si el frontend y la API se publican en dominios distintos. |

En el frontend solo existe `VITE_API_URL`, y únicamente si la API está en otro dominio. Ver `frontend/.env.production.example`.

## Scripts útiles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Frontend (:5173) y backend (:3000) en modo desarrollo |
| `npm run build` | Build de producción: frontend, copia a `backend/public`, Prisma (generate, migrate y seed de referencia) y `next build` |
| `npm run typecheck` | TypeScript de backend y frontend |
| `npm run test:unit` | Unitarias de backend y frontend |
| `npm run test:e2e` | Pruebas de API y UI con Playwright (ver TESTING.md) |
| `npm run db:start` / `npm run db:stop` | MySQL local en Windows |
| `npm run db:migrate -w backend` | Crea y aplica migraciones (desarrollo) |
| `npm run db:migrate:deploy -w backend` | Aplica migraciones existentes (producción y CI) |
| `npm run db:seed -w backend` | Datos de referencia y datos demo |
| `npm run db:seed:prod -w backend` | Solo datos de referencia (ciudades y categorías) |
| `npm run db:studio -w backend` | Prisma Studio para ver la base |

## Documentación

- [docs/API.md](./docs/API.md): referencia de la API REST.
- [TESTING.md](./TESTING.md): niveles de pruebas, cómo correrlas y el pipeline de CI.
- [DEPLOYMENT.md](./DEPLOYMENT.md): despliegue en Hostinger o en cualquier servidor con Node.js y MySQL.
