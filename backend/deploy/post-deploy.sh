#!/usr/bin/env bash
# Script de despliegue para el panel "Git" de hPanel (Hostinger).
# Configúralo como "Deployment script" apuntando a backend/deploy/post-deploy.sh.
# Se ejecuta DESPUÉS de cada git pull, con cwd = raíz de la app (backend/).
set -e

echo "== Instalando dependencias =="
npm install

echo "== Generando Prisma Client =="
npx prisma generate

echo "== Aplicando migraciones pendientes =="
npx prisma migrate deploy

echo "== Sembrando datos de referencia (ciudades/categorías, idempotente) =="
npm run db:seed:prod

echo "== Compilando Next.js =="
npm run build

echo "== Listo. Reinicia la app Node desde hPanel > Avanzado > Node.js para aplicar los cambios =="
