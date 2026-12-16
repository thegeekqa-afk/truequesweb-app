import { expect, type APIRequestContext, type APIResponse } from "@playwright/test";
import { listingData, newUserData, type ListingInput } from "./data";
import { solidPng } from "./files";

export type Session = { token: string; user: { id: string; name: string; email: string } };
export type Category = { id: string; name: string; slug: string };

/**
 * Cliente de la API de Truequesweb para pruebas. Encapsula rutas y headers para
 * que las especificaciones lean como reglas de negocio, no como HTTP.
 */
export class TruequesApi {
  constructor(private readonly request: APIRequestContext) {}

  private auth(session?: Session): Record<string, string> {
    return session ? { Authorization: `Bearer ${session.token}` } : {};
  }

  get(path: string, session?: Session) {
    return this.request.get(`/api${path}`, { headers: this.auth(session) });
  }

  post(path: string, data: unknown, session?: Session) {
    return this.request.post(`/api${path}`, { data, headers: this.auth(session) });
  }

  put(path: string, data: unknown, session?: Session) {
    return this.request.put(`/api${path}`, { data, headers: this.auth(session) });
  }

  delete(path: string, session?: Session) {
    return this.request.delete(`/api${path}`, { headers: this.auth(session) });
  }

  // ---- flujos de alto nivel ----

  /** Registra un usuario nuevo; con cityId queda registrado en esa ciudad (y su país). */
  async register(name?: string, { cityId }: { cityId?: string } = {}): Promise<Session & { password: string }> {
    const data = newUserData(name);
    const res = await this.post("/auth/register", { ...data, cityId });
    await expectStatus(res, 200);
    return { ...(await res.json()), password: data.password };
  }

  upload(session: Session | undefined, file: { name: string; mimeType: string; buffer: Buffer }) {
    return this.request.post("/api/uploads", { multipart: { file }, headers: this.auth(session) });
  }

  async uploadPhoto(session: Session): Promise<string> {
    const res = await this.upload(session, { name: "foto.png", mimeType: "image/png", buffer: solidPng() });
    await expectStatus(res, 201);
    return (await res.json()).url;
  }

  /** Id de una ciudad conocida (las de referencia, con coordenadas). */
  async cityId(country: string, name: string): Promise<string> {
    const res = await this.get("/cities");
    await expectStatus(res, 200);
    const found = ((await res.json()) as { id: string; country: string; name: string }[]).find(
      (c) => c.country === country && c.name === name
    );
    expect(found, `ciudad ${name}, ${country}`).toBeTruthy();
    return found!.id;
  }

  async categories(): Promise<Category[]> {
    const res = await this.get("/categories");
    await expectStatus(res, 200);
    return res.json();
  }

  async category(slug: string) {
    const found = (await this.categories()).find((c) => c.slug === slug);
    expect(found, `categoría ${slug}`).toBeTruthy();
    return found!;
  }

  async createListing(session: Session, overrides: Partial<ListingInput> = {}) {
    const category = await this.category("electronica");
    const photo = await this.uploadPhoto(session);
    const res = await this.post("/listings", listingData(category.id, photo, overrides), session);
    await expectStatus(res, 201);
    return res.json();
  }

  async like(session: Session, listingId: string) {
    const res = await this.post("/likes", { listingId }, session);
    await expectStatus(res, 200);
    return res.json();
  }
}

/** expect del status con el cuerpo en el mensaje: el fallo se diagnostica sin re-ejecutar. */
export async function expectStatus(res: APIResponse, status: number) {
  if (res.status() !== status) {
    expect(res.status(), `${res.url()} -> ${await res.text()}`).toBe(status);
  }
}
