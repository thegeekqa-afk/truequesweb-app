import { test as base, type Page } from "@playwright/test";
import { TruequesApi, type Session } from "./api-client";

type Fixtures = {
  api: TruequesApi;
  /** Usuario nuevo, registrado por API, exclusivo de cada prueba. */
  user: Session & { password: string };
  /** Inicia sesión en el navegador inyectando el token (sin pasar por el formulario). */
  loginAs: (session: Session) => Promise<void>;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new TruequesApi(request));
  },
  user: async ({ api }, use) => {
    await use(await api.register("Usuario QA"));
  },
  loginAs: async ({ page }, use) => {
    await use((session) => injectSession(page, session));
  },
});

export const TOKEN_STORAGE_KEY = "truequesweb_token";

async function injectSession(page: Page, session: Session) {
  await page.addInitScript(
    ([key, token]) => window.localStorage.setItem(key, token),
    [TOKEN_STORAGE_KEY, session.token] as const
  );
}

export { expect } from "@playwright/test";
