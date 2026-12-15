# Truequesweb

Marketplace de trueques entre usuarios (React + Vite en el frontend, Next.js API REST en el backend, MySQL como base de datos).

## Estructura

- `frontend/` — SPA en React + Vite + TypeScript + Tailwind + shadcn/ui
- `backend/` — API REST en Next.js (App Router, solo rutas `/api/*`) + Prisma + MySQL
- `.mysql/` — datos y config de una instancia local de MySQL corriendo como proceso (no como servicio de Windows)
- `scripts/` — utilidades para arrancar/parar MySQL local

## Requisitos

- Node.js 20+ (probado con 22)
- MySQL Server 8.4 instalado en `C:\Program Files\MySQL\MySQL Server 8.4` (vía `winget install Oracle.MySQL`)

## Levantar el entorno local

```powershell
# 1. Arrancar MySQL local (si no esta corriendo)
npm run db:start

# 2. Instalar dependencias (una sola vez, o cuando cambien los package.json)
npm install

# 3. Variables de entorno (una sola vez)
# copiar backend/.env.example a backend/.env y completar DATABASE_URL y JWT_SECRET

# 4. Migrar y poblar la base de datos (una sola vez, o cuando cambie el schema)
npm run db:migrate -w backend
npm run db:seed -w backend

# 5. Levantar frontend (:5173) y backend (:3000) juntos
npm run dev
```

Luego abre `http://localhost:5173`.

Para detener MySQL cuando termines: `npm run db:stop`.

## Notas

- El frontend llama a la API vía proxy de Vite (`/api` -> `http://localhost:3000`), así que no hay problemas de CORS en desarrollo.
- Las imágenes subidas se guardan en `backend/public/uploads/` (no se suben a git).
- Repo: https://github.com/thegeekqa-afk/truequesweb-app (privado).

## Despliegue

Ver [`DEPLOYMENT.md`](./DEPLOYMENT.md) para la guía de despliegue en Hostinger (plan Business).
