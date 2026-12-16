# Despliegue

Truequesweb se despliega como **una sola aplicación Node.js**: el backend (Next.js) sirve la API (`/api/*`) y también el frontend compilado. Todo queda en un dominio y un puerto, sin CORS.

**Cómo funciona el build** (`npm run build`):

1. Compila el frontend (`frontend/dist`).
2. Lo copia a `backend/public/`.
3. Genera el cliente de Prisma.
4. Aplica las migraciones y siembra los datos de referencia (ciudades y categorías), con `backend/scripts/migrate-and-seed.js`.
5. Corre `next build`.

En ejecución, `backend/server.js` levanta Next.js. La ruta catch-all `backend/src/app/[[...slug]]/route.ts` devuelve `index.html` para cualquier ruta que no sea `/api/*` ni un archivo, así que recargar `/catalogo/123` funciona.

Hay dos opciones de despliegue:

- [A. Hostinger (Web Apps Hosting)](#a-hostinger-web-apps-hosting): es como está publicado hoy https://truequesweb.geekqa.net.
- [B. Cualquier servidor Linux (VPS)](#b-cualquier-servidor-linux-vps) con Node.js y MySQL.

## Variables de entorno de producción

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `mysql://USUARIO:CONTRASEÑA@127.0.0.1:3306/BASE`. Usa `127.0.0.1` en lugar de `localhost`, porque `localhost` puede resolver a IPv6. Si la contraseña tiene caracteres especiales, van codificados (por ejemplo, `@` como `%40`). |
| `JWT_SECRET` | Un valor aleatorio largo y propio de producción: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. **Nunca lo escribas en el repo.** |
| `APP_URL` | `https://tu-dominio`, sin barra final. Se usa en el enlace del correo de recuperación. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | El buzón que envía los correos (por ejemplo, `smtp.hostinger.com`, puerto 465). Sin estas variables, el correo de recuperación no se envía: solo queda en el log. |
| `UPLOADS_DIR` | Opcional. Carpeta de fotos fuera del código para que sobreviva a cada deploy. Por defecto es `~/truequesweb-uploads`. |
| `PORT` | Opcional. Puerto de `server.js` (por defecto 3000). |
| `RUN_BUILD_ON_INSTALL` | `true`, **solo en Hostinger** (ver abajo). |

Plantilla: [`backend/.env.production.example`](./backend/.env.production.example).

## A. Hostinger (Web Apps Hosting)

Requisitos:

- Un plan con Web Apps Hosting (Business o superior).
- El dominio agregado en hPanel.
- Acceso de Hostinger al repo de GitHub.

### 1. Base de datos

En **hPanel → Bases de datos → MySQL**, crea una base y un usuario con todos los privilegios sobre ella. La app y la base están en el mismo servidor, así que el host es `127.0.0.1`.

### 2. Crear la Web App

Entra a **hPanel → Sitios web → Crear sitio web → Web App → Importar repositorio de Git**. No uses «Avanzado → Git» de un sitio existente: ese flujo no corre `npm`.

1. Elige el repo y la rama `master`.
2. **Root directory:** `.` (la raíz; el build necesita `frontend/` y `backend/`).
3. **Framework:** «Other» si no lo detecta.
4. **Build command:** `None`. El build lo dispara `postinstall` (ver abajo).
5. **Entry file:** `backend/server.js`.
6. **Variables de entorno:** las de la tabla de arriba, más `RUN_BUILD_ON_INSTALL=true`.
7. Conecta el dominio y despliega. Revisa el log del build.
8. Activa el certificado SSL gratuito en **Seguridad → SSL**.

**Por qué funciona con «Build command: None».** El panel siempre corre `npm install`, y npm ejecuta el hook `postinstall` (`scripts/postinstall.js`). Si ve `RUN_BUILD_ON_INSTALL=true`, corre `npm run build`. En tu máquina esa variable no existe, así que `npm install` no compila nada.

**Auto-deploy:** cada push a `master` vuelve a compilar y publicar. En GitHub Actions, `production-smoke.yml` espera a que el sitio publique la nueva versión y corre las pruebas `@readonly` contra él.

**Migraciones:** corren en el build, nunca al arrancar. El hosting compartido limita los procesos, y lanzar el CLI de Prisma en cada arranque dejaba la app reiniciándose. Si el build no tiene una `DATABASE_URL` real, el paso se salta con un aviso. En ese caso, córrelo a mano:

```bash
npm run db:migrate:deploy -w backend
npm run db:seed:prod -w backend
```

## B. Cualquier servidor Linux (VPS)

Ejemplo con Ubuntu 22.04 o 24.04, Node.js 22, MySQL 8, PM2 y nginx.

```bash
# 1. Dependencias del sistema
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs mysql-server nginx
sudo npm install -g pm2

# 2. Base de datos y usuario (cambia la contraseña)
sudo mysql -e "CREATE DATABASE truequesweb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  CREATE USER 'truequesweb'@'127.0.0.1' IDENTIFIED BY 'CAMBIA_ESTA_CLAVE';
  GRANT ALL PRIVILEGES ON truequesweb.* TO 'truequesweb'@'127.0.0.1'; FLUSH PRIVILEGES;"

# 3. Código y variables
git clone https://github.com/thegeekqa-afk/truequesweb-app.git /srv/truequesweb
cd /srv/truequesweb
cp backend/.env.production.example backend/.env.production
nano backend/.env.production   # DATABASE_URL, JWT_SECRET, APP_URL, SMTP_*, UPLOADS_DIR

# 4. Instalar y compilar (incluye migraciones y datos de referencia)
npm ci
npm run build

# 5. Arrancar y dejarlo como servicio
pm2 start backend/server.js --name truequesweb
pm2 save && pm2 startup
```

`server.js` carga `backend/.env.production` por su cuenta. Luego configura nginx como proxy inverso hacia el puerto 3000 y activa HTTPS con `sudo certbot --nginx`:

```nginx
server {
  server_name tu-dominio.com;
  client_max_body_size 10m;   # fotos de hasta ~2 MB después de comprimir
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

**Para actualizar:**

```bash
cd /srv/truequesweb
git pull
npm ci
npm run build
pm2 restart truequesweb
```

**Respaldos:** la base de datos (`mysqldump`) y la carpeta `UPLOADS_DIR`.

## Verificación después de desplegar

- `https://tu-dominio/` carga la portada, y `https://tu-dominio/api/categories` devuelve JSON.
- Recargar `/catalogo` sigue mostrando la app (no un 404).
- El registro, el login y crear una publicación con foto funcionan. La foto carga desde `/uploads/...`.
- «¿Olvidaste tu contraseña?» envía el correo (requiere las `SMTP_*`).
- Desde tu máquina, corre las pruebas de solo lectura contra el sitio:

  ```powershell
  $env:BASE_URL = "https://tu-dominio"; npm test --prefix tests
  ```

## Problemas frecuentes

- **El build falla en «migrate-and-seed».** El log muestra el error de Prisma. Revisa:
  - `DATABASE_URL`: sin comillas, con `mysql://`, host `127.0.0.1` y la contraseña codificada.
  - Los privilegios del usuario sobre la base.
  - Los nombres de tabla: en Linux, MySQL distingue mayúsculas (`Listing`, no `listing`).
- **«DATABASE_URL no está definida o no es una URL mysql:// válida» al arrancar:** falta la variable en el entorno de ejecución.
- **El log no muestra «RUN_BUILD_ON_INSTALL=true -> corriendo build…» (Hostinger):** la variable no estaba guardada antes del deploy, o tiene comillas o espacios.
- **«tsc / vite / prisma: not found»:** se instalaron solo las dependencias de producción. El build necesita las devDependencies (`npm install --include=dev`).
- **Una ruta del cliente da 404 al recargar:** no se copió `backend/public/index.html`, porque el build se cortó antes del paso `copy:frontend`.
- **Las fotos no cargan:** revisa que `UPLOADS_DIR` exista y tenga permisos de escritura para el usuario que corre Node.
- **«Can't reach database server» con tráfico:** el hosting limita las conexiones por usuario. `server.js` agrega `connection_limit=5` si la URL no lo trae; bájalo si hace falta.

## Datos demo en un entorno nuevo

El build solo siembra datos de referencia y nunca crea cuentas. Para tener el usuario y las publicaciones demo, corre una sola vez `npm run db:seed -w backend` apuntando a esa base. Después cambia la contraseña de `demo@truequesweb.com`: la de ejemplo (`demo12345`) es pública en el repo.
