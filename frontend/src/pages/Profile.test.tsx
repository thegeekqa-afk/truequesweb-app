import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Profile } from "@/pages/Profile";
import { makeListing } from "@/test/fixtures";

// Igual que el contexto real: el mismo objeto de usuario en cada render.
const auth = vi.hoisted(() => ({
  user: { id: "u1", name: "Lucía", email: "lucia@example.test", city: null, pointsBalance: 30 },
  refreshUser: () => {},
}));
vi.mock("@/lib/authContext", () => ({ useAuth: () => auth }));

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

const received = {
  id: "o1",
  message: "Hola",
  kind: "DIRECT",
  status: "PENDING",
  pointsAmount: null,
  moneyAmountCents: null,
  escrowStatus: "NONE",
  createdAt: "2026-12-16T15:30:00.000Z",
  respondedAt: null,
  listing: { id: "l1", title: "Nintendo Switch", images: [] },
  sender: { id: "u2", name: "Beto" },
  counterListing: { id: "x", title: "Cámara réflex", images: [{ url: "/uploads/listings/c.jpg" }] },
};

let fetchMock: ReturnType<typeof vi.fn>;
let offersBody: { received: unknown[]; sent: unknown[] };

beforeEach(() => {
  offersBody = { received: [received], sent: [] };
  fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/me/listings") {
      return json({
        items: [makeListing(), makeListing({ id: "l2", title: "Bicicleta" }), makeListing({ id: "l3", status: "TRADED" })],
        counts: { total: 3, active: 2, inactive: 0, traded: 1 },
      });
    }
    if (url === "/api/offers") return json(offersBody);
    if (url === "/api/points/ledger") return json([]);
    if (url === "/api/impact") return json({ totalCo2Kg: 0, itemsTraded: 0 });
    if (url === "/api/cities") return json([]);
    if (url === "/api/offers/o1/accept" && init?.method === "POST") {
      return json({ id: "o1", status: "ACCEPTED", matchId: "m1", bonusPoints: 10 });
    }
    if (url === "/api/auth/forgot-password" && init?.method === "POST") {
      return json({ ok: true, message: "Si el correo está registrado, te enviamos un enlace." });
    }
    return json({});
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/perfil/:section?" element={<Profile />} />
        <Route path="/" element={<p>inicio</p>} />
      </Routes>
    </MemoryRouter>
  );

describe("Perfil", () => {
  it("muestra el número de publicaciones del usuario", async () => {
    renderAt("/perfil");
    expect(await screen.findByTestId("profile-listings-count")).toHaveTextContent("3 publicaciones");
    expect(await screen.findByRole("link", { name: /^3\s*Publicaciones$/ })).toHaveAttribute(
      "href",
      "/perfil/publicaciones"
    );
  });

  it("tiene un menú lateral hacia publicaciones y propuestas", async () => {
    renderAt("/perfil");
    const nav = screen.getByRole("navigation", { name: "Secciones del perfil" });
    expect(within(nav).getByRole("link", { name: /Mis publicaciones/ })).toHaveAttribute("href", "/perfil/publicaciones");
    expect(within(nav).getByRole("link", { name: /Propuestas recibidas/ })).toHaveAttribute("href", "/perfil/recibidas");
    expect(within(nav).getByRole("link", { name: /Propuestas enviadas/ })).toHaveAttribute("href", "/perfil/enviadas");
  });

  it("navegar desde el menú cambia de sección", async () => {
    renderAt("/perfil");
    fireEvent.click(screen.getByRole("link", { name: /Propuestas recibidas/ }));
    expect(await screen.findByRole("heading", { name: "Propuestas recibidas" })).toBeInTheDocument();
    expect(await screen.findByRole("img", { name: "Foto de Cámara réflex" })).toBeInTheDocument();
  });

  it("Mis publicaciones lista todas, con editar y borrar", async () => {
    renderAt("/perfil/publicaciones");
    expect(await screen.findByRole("link", { name: "Editar Bicicleta" })).toBeInTheDocument();
    expect(screen.getAllByTestId("my-listing")).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: /^Borrar / })).toHaveLength(3);
  });

  it("recordar contraseña envía el correo al email de la cuenta", async () => {
    renderAt("/perfil");
    fireEvent.click(screen.getByRole("button", { name: "Enviarme el correo" }));
    expect(await screen.findByRole("status")).toHaveTextContent("te enviamos un enlace");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/forgot-password",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ email: "lucia@example.test" }) })
    );
  });

  it("aceptar una propuesta lleva al chat del trueque y avisa del bono", async () => {
    renderAt("/perfil/recibidas");
    fireEvent.click(await screen.findByRole("button", { name: "Aceptar" }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("¡Trueque aceptado! Ambos ganaron 10 puntos");
    expect(within(status).getByRole("link", { name: /Ir al chat/ })).toHaveAttribute("href", "/matches/m1");
  });

  it("una sección desconocida vuelve al resumen", async () => {
    renderAt("/perfil/no-existe");
    expect(await screen.findByRole("heading", { name: "Hola, Lucía" })).toBeInTheDocument();
  });

  it("Mis datos: muestra nombre y correo y confirma al guardar país y ciudad", async () => {
    renderAt("/perfil/datos");
    expect(screen.getByRole("heading", { name: "Mis datos" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre")).toHaveValue("Lucía");
    expect(screen.getByLabelText("Correo")).toHaveValue("lucia@example.test");
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Tus datos se guardaron correctamente.");
  });

  it("pagina las propuestas recibidas de 20 en 20", async () => {
    offersBody = {
      received: Array.from({ length: 25 }, (_, i) => ({ ...received, id: `o${i}`, message: `Propuesta ${i}` })),
      sent: [],
    };
    renderAt("/perfil/recibidas");
    expect(await screen.findAllByTestId("offer-card")).toHaveLength(20);
    fireEvent.click(screen.getByRole("button", { name: "Página 2" }));
    expect(screen.getAllByTestId("offer-card")).toHaveLength(5);
    expect(screen.getByText("“Propuesta 24”")).toBeInTheDocument();
  });

  it("en propuestas enviadas muestra el dueño del artículo", async () => {
    offersBody = {
      received: [],
      sent: [{ ...received, id: "s1", sender: undefined, listing: { ...received.listing, owner: { id: "u9", name: "Marta" } } }],
    };
    renderAt("/perfil/enviadas");
    expect(await screen.findByTestId("offer-owner")).toHaveTextContent("Marta");
    expect(screen.getByTestId("offer-card")).toHaveTextContent("Pediste Nintendo Switch a Marta");
  });
});
