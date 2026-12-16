import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, IS_LOCAL_TARGET, MAIL_OUTBOX_DIR } from "./support/env";

const CI = !!process.env.CI;

/**
 * Dos proyectos sobre el mismo sitio:
 *  - api:          contrato y reglas de negocio de /api (sin navegador).
 *  - ui-chromium:  smoke de las rutas principales en el navegador.
 *
 * Contra un destino que no es local (BASE_URL de producción) solo se corren
 * las pruebas @readonly, que no crean datos.
 */
export default defineConfig({
  testDir: ".",
  outputDir: "reports/test-results",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  grep: IS_LOCAL_TARGET ? undefined : /@readonly/,
  reporter: CI
    ? [["list"], ["html", { outputFolder: "reports/html", open: "never" }], ["junit", { outputFile: "reports/junit.xml" }], ["github"]]
    : [["list"], ["html", { outputFolder: "reports/html", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "es-ES",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "api", testDir: "./api" },
    { name: "ui-chromium", testDir: "./e2e", use: { ...devices["Desktop Chrome"] } },
  ],
  // Sin BASE_URL se levanta el build de producción local (requiere `npm run build`
  // en la raíz y una DATABASE_URL de pruebas). En CI lo arranca este mismo bloque.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "node ../backend/server.js",
        url: `${BASE_URL}/api/categories`,
        reuseExistingServer: !CI,
        timeout: 120_000,
        stdout: "pipe",
        stderr: "pipe",
        env: { PORT: "3000", NODE_ENV: "production", MAIL_OUTBOX_DIR },
      },
});
