# Despliegue en Hostinger (plan Business, desde GitHub)

Guía para desplegar Truequesweb en un hosting compartido de Hostinger (plan Business),
usando el repo privado de GitHub: `https://github.com/thegeekqa-afk/truequesweb-app`.

## Arquitectura

El hosting compartido de Hostinger solo permite **una app Node.js por dominio/subdominio**
(gestionada por su panel, sin PM2/Nginx propios). Por eso el backend y el frontend se
despliegan por separado:

| Parte | Dónde vive | Cómo se despliega |
|---|---|---|
| Frontend (React/Vite, estático) | `https://truequesweb.geekqa.net` (dominio principal, `public_html`) | GitHub Actions compila y sube `frontend/dist/` por FTPS en cada push |
| Backend (API Next.js) | `https://api.truequesweb.geekqa.net` (subdominio, Node.js App de hPanel) | Git deploy de hPanel (clona/actualiza el repo) + script de build |
| Base de datos | MySQL de hPanel | Se crea una vez en el panel |

Como quedan en dominios distintos, el frontend llama a la API por **URL absoluta**
(`VITE_API_URL`) y el backend solo acepta peticiones de ese origen (`CORS_ORIGIN`) —
ya están soportados en el código (ver `backend/next.config.mjs`, `frontend/src/lib/apiClient.ts`).

## Requisitos previos

- Plan Hostinger Business activo, con el dominio `geekqa.net` ya agregado.
- Acceso a hPanel.
- El repo `thegeekqa-afk/truequesweb-app` (ya está creado y con el código subido).

## Paso 1 — Base de datos MySQL

En hPanel → **Bases de datos → Bases de datos MySQL**:
1. Crea una base de datos (anota el nombre completo, suele llevar un prefijo tipo `u123456789_`).
2. Crea un usuario y contraseña para esa base, con todos los privilegios sobre ella.
3. Anota el **host** que te muestre el panel (normalmente `localhost`).

## Paso 2 — Subdominio para la API

En hPanel → **Dominios → Subdominios**, crea `api.truequesweb.geekqa.net` apuntando
a una carpeta nueva, por ejemplo `domains/geekqa.net/api.truequesweb/`.

## Paso 3 — Node.js App (backend)

En hPanel → **Avanzado → Node.js**:
1. Crear aplicación.
2. **Dominio**: `api.truequesweb.geekqa.net`.
3. **Raíz de la aplicación**: la carpeta del subdominio del paso 2, apuntando al subdirectorio `backend` del repo una vez clonado (ej. `domains/geekqa.net/api.truequesweb/backend`).
4. **Versión de Node**: 20.x.
5. **Archivo de arranque (startup file)**: `server.js`.
6. **Variables de entorno**: copia `backend/.env.production.example` y completa con los datos reales:
   - `DATABASE_URL` (del paso 1)
   - `JWT_SECRET` (genera uno nuevo, no reutilices el de desarrollo)
   - `CORS_ORIGIN=https://truequesweb.geekqa.net`
   - `PUBLIC_BACKEND_URL=https://api.truequesweb.geekqa.net`

Hostinger suele dejar cargar estas variables pegando el contenido del `.env` directamente
en la sección "Variables de entorno" de la app Node.js, o subiendo un archivo `.env` por
el administrador de archivos/SSH a la raíz de la app — usa lo que te ofrezca tu panel.

## Paso 4 — Conectar el repositorio (Git deploy)

En hPanel → **Avanzado → Git**:
1. Agregar repositorio: `git@github.com:thegeekqa-afk/truequesweb-app.git`, rama `master`.
2. hPanel genera una clave SSH pública propia de este hosting — cópiala.
3. En GitHub: `Settings → Deploy keys` del repo → **Add deploy key**, pega la clave (solo lectura, no hace falta "Allow write access").
4. **Ruta de despliegue**: la misma carpeta del subdominio (`domains/geekqa.net/api.truequesweb/`).
5. **Script de despliegue**: `backend/deploy/post-deploy.sh` (instala dependencias, genera Prisma, aplica migraciones, siembra ciudades/categorías y compila — ver ese archivo).

## Paso 5 — Primer despliegue

1. En el panel de Git, pulsa **Desplegar** (primer clone + corre el script).
2. Revisa el log del script: debe terminar con "Compilando Next.js" sin errores.
3. En **Avanzado → Node.js**, reinicia la aplicación.
4. Prueba: `https://api.truequesweb.geekqa.net/api/categories` debe devolver el JSON de categorías.

## Paso 6 — Frontend

### Opción recomendada: GitHub Actions (automático en cada push)

Ya existe `.github/workflows/deploy-frontend.yml`. Solo falta configurar los secretos
en GitHub → `Settings → Secrets and variables → Actions` del repo:

| Secret | Valor |
|---|---|
| `FTP_SERVER` | Host FTP de hPanel (hPanel → Archivos → Cuentas FTP) |
| `FTP_USERNAME` | Usuario FTP |
| `FTP_PASSWORD` | Contraseña FTP |
| `FTP_SERVER_DIR` | Carpeta pública del dominio principal, normalmente `public_html/` |
| `VITE_API_URL` | `https://api.truequesweb.geekqa.net/api` |

Con eso configurado, cada `git push` a `master` que toque `frontend/` compila y sube
automáticamente. También puedes dispararlo a mano desde la pestaña **Actions** del repo
("Run workflow").

### Alternativa manual (sin Actions)

```powershell
cd frontend
$env:VITE_API_URL = "https://api.truequesweb.geekqa.net/api"
npm run build
```

Sube el contenido de `frontend/dist/` (no la carpeta en sí, su contenido) a `public_html/`
con el Administrador de archivos de hPanel o un cliente FTP.

## Paso 7 — SSL

En hPanel → **Seguridad → SSL**, activa el certificado gratuito tanto para
`truequesweb.geekqa.net` como para `api.truequesweb.geekqa.net`. Hostinger lo renueva solo.

## Verificación final

- `https://truequesweb.geekqa.net` carga la app.
- Registro/login funcionan (confirma que `VITE_API_URL` y `CORS_ORIGIN` coincidan exactamente, con `https://` y sin barra final).
- Crear una publicación con foto: la imagen debe cargar desde `https://api.truequesweb.geekqa.net/uploads/...`.
- `npm run db:seed:prod` solo siembra ciudades/categorías — **no** crea ningún usuario. Si quieres datos de ejemplo (usuario y publicaciones demo) en este entorno, corre `npm run db:seed` una sola vez a mano y cambia esa contraseña después, ya que es pública en el repo (`demo12345`).

## Actualizar en el futuro

Cada push a `master`:
- Si tocaste `frontend/`: Actions lo despliega solo.
- Si tocaste `backend/`: entra a hPanel → Git → **Desplegar** (vuelve a correr `post-deploy.sh`), y reinicia la app Node.js al terminar.

## Troubleshooting

- **La app Node no arranca**: revisa los logs en hPanel → Avanzado → Node.js → "Ver logs". Causa típica: `DATABASE_URL` mal copiada o `npm run build` falló en el deploy anterior.
- **CORS bloqueado en el navegador**: `CORS_ORIGIN` en el backend debe ser exactamente el origen del frontend (protocolo + dominio, sin ruta ni barra final).
- **Las imágenes no cargan**: falta `PUBLIC_BACKEND_URL` en el `.env` de producción, o no coincide con el dominio real de la API.
- **Error de migración de Prisma**: confirma que el usuario de MySQL tenga privilegios completos sobre esa base específica (no hace falta acceso a otras bases en este hosting).
