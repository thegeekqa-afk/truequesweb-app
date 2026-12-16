# Pruebas automatizadas

Truequesweb tiene tres niveles de pruebas. Corren en GitHub Actions en cada push, pero solo las que el cambio puede afectar.

| Nivel | Herramienta | Dónde vive | Qué cubre | Necesita |
|---|---|---|---|---|
| Unitarias backend | Vitest | `backend/tests/unit` | Lógica de `src/lib` y route handlers con Prisma simulado: auth y recuperación de contraseña, publicaciones, propuestas y aceptación, puntos, matches, notificaciones, deseos, likes, descubrir, fotos y correo | Nada |
| Unitarias frontend | Vitest + Testing Library (jsdom) | `frontend/src/**/*.test.tsx` | Utilidades, cliente de API, componentes y páginas: catálogo, paginador, campanita, perfil, propuestas, publicar, deseos, recuperar contraseña | Nada |
| API | Playwright (`request`) | `tests/api` | Contrato y reglas de negocio de `/api` contra el servidor real con MySQL | Build + MySQL |
| Smoke de UI | Playwright (Chromium) | `tests/e2e` | Rutas principales en el navegador: páginas públicas, registro y login, publicar, perfil, match y chat, deseos y canje con puntos | Build + MySQL |

## Estructura

```
backend/
  vitest.config.ts
  tests/
    helpers/          # setup, doble de Prisma, requests autenticadas
    unit/lib/         # lógica pura de src/lib
    unit/routes/      # route handlers (sin servidor ni base)
frontend/
  vitest.config.ts
  src/test/           # setup de Testing Library y fixtures
  src/**/*.test.tsx   # junto al código que prueban
tests/                # paquete aparte (NO es workspace): Playwright no se instala en el build de producción
  playwright.config.ts
  support/            # entorno, datos únicos, PNG en memoria, cliente de API, fixtures
  api/                # *.spec.ts de la API
  e2e/pages/          # page objects
  e2e/smoke/          # *.spec.ts de UI
.github/workflows/
  ci.yml              # pipeline por áreas impactadas
  playwright.yml      # workflow reutilizable (MySQL + build + un proyecto de Playwright)
  production-smoke.yml# smoke @readonly contra producción tras cada deploy de master
```

## Cómo correrlas en local

Unitarias (sin base de datos):

```powershell
npm run test:unit
```

```powershell
npm run test:coverage -w backend
```

API y UI necesitan el build de producción y una base MySQL **de pruebas** (se crean usuarios y publicaciones):

```powershell
npm ci --prefix tests
```

```powershell
npx --prefix tests playwright install chromium
```

```powershell
npm run build
```

Luego, con `DATABASE_URL` apuntando a una base vacía de pruebas, migrada y con los datos de referencia (`npm run db:migrate:deploy -w backend` y `npm run db:seed:prod -w backend`):

```powershell
npm run test:e2e
```

Playwright levanta `backend/server.js` en el puerto 3000. Si ya hay algo corriendo en ese puerto, lo reutiliza.

Otros comandos dentro de `tests/`:

- `npm run test:api`: solo API.
- `npm run test:ui`: solo UI.
- `npm run report`: abre el reporte HTML con trazas, capturas y video de los fallos.

### Contra producción (solo lectura)

Con `BASE_URL` apuntando a un sitio que no es local, solo corren las pruebas etiquetadas `@readonly`, que no crean datos. Así el mismo set sirve como smoke post-deploy:

```powershell
$env:BASE_URL = "https://truequesweb.geekqa.net"; npm test --prefix tests
```

## Pipeline (CI/CD)

`ci.yml` detecta qué cambió y corre solo lo afectado:

| Si cambia… | Unit backend | Unit frontend | Build | API | UI |
|---|---|---|---|---|---|
| `backend/**` (incluye Prisma y migraciones) | ✔ | | ✔ | ✔ | ✔ |
| `frontend/**` | | ✔ | ✔ | | ✔ |
| `tests/api/**` | | | ✔ | ✔ | |
| `tests/e2e/**` | | | ✔ | | ✔ |
| `tests/support`, config de tests | | | ✔ | ✔ | ✔ |
| `package.json`, lockfile raíz, `ci.yml` | ✔ | ✔ | ✔ | ✔ | ✔ |
| Solo docs (`*.md`) | | | | | |

- En master se compara contra el commit anterior. En otras ramas se compara contra master, y los checks aparecen en el PR.
- El build se hace una sola vez, con el mismo `npm run build` que usa Hostinger, y se comparte como artefacto con los jobs de API y UI.
- Esos jobs usan MySQL 8 en Linux. Ahí aparecen problemas que no se ven en Windows, como los nombres de tabla sensibles a mayúsculas.
- El job final **CI** resume el resultado. Conviene marcarlo como *required* en la protección de la rama `master`.
- Cada job sube sus reportes (JUnit, cobertura, HTML de Playwright con trazas) como artefactos. Los fallos aparecen como anotaciones en el commit.
- Después de un CI exitoso en master, `production-smoke.yml` espera a que Hostinger publique y corre las pruebas `@readonly` contra el sitio real. También corre a diario y a mano.

> **Sobre el CD:** Hostinger despliega automáticamente cada push a `master`, en paralelo al CI. Para que un CI en rojo **bloquee** el deploy, hay dos opciones:
> - Desactivar el auto-deploy de Hostinger y desplegar desde un job de Actions que dependa de `CI`. Esto requiere un token de la API de Hostinger como secreto.
> - Trabajar con PRs hacia `master`, con el check **CI** marcado como obligatorio.

## Convenciones

- Cada prueba crea sus propios datos: usuarios con email único y fotos PNG generadas en memoria. No depende de datos sembrados ni del orden de ejecución, y corre en paralelo.
- La sesión en las pruebas de UI se inyecta con el token (fixture `loginAs`). El formulario de login se prueba solo en `auth.spec.ts`.
- Selectores por rol, etiqueta y texto accesible (`getByRole`, `getByLabel`), no por clases CSS.
- Las etiquetas `@smoke` y `@readonly` permiten filtrar con `--grep`.
