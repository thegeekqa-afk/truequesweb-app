import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Wishlist } from "@/pages/Wishlist";
import { makeListing } from "@/test/fixtures";

const medellin = { id: "c-med", name: "Medellín", country: "Colombia", latitude: 6.2, longitude: -75.5 };
const auth = vi.hoisted(() => ({
  user: {
    id: "u1",
    name: "Lucía",
    email: "lucia@example.test",
    city: { id: "c-med", name: "Medellín", country: "Colombia", latitude: 6.2, longitude: -75.5 },
    pointsBalance: 0,
  },
}));
vi.mock("@/lib/authContext", () => ({ useAuth: () => auth }));

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async (url: string) => {
    if (url === "/api/likes") {
      return json([
        { ...makeListing({ id: "a", title: "Guitarra", owner: { id: "u2", name: "Beto" } }), likedAt: "2026-12-16T10:00:00Z" },
        { ...makeListing({ id: "b", title: "Patineta", owner: { id: "u3", name: "Caro" } }), likedAt: "2026-12-15T10:00:00Z" },
      ]);
    }
    if (url === "/api/wishlist") return json([]);
    if (url === "/api/categories") return json([]);
    if (url === "/api/cities") return json([medellin]);
    if (url.startsWith("/api/wishlist/suggestions")) {
      const q = new URL(url, "http://x").searchParams.get("q");
      return json({
        city: { id: "c-med", name: "Medellín", country: "Colombia" },
        items: q === "bici" ? [makeListing({ id: "s1", title: "Bicicleta de ruta", owner: { id: "u4", name: "Dani" } })] : [],
      });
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
        <Route path="/deseos/:section?" element={<Wishlist />} />
      </Routes>
    </MemoryRouter>
  );

describe("Mis deseos", () => {
  it("tiene un menú lateral con la sección de artículos que me gustaron", async () => {
    renderAt("/deseos");
    const nav = screen.getByRole("navigation", { name: "Secciones de mis deseos" });
    const link = within(nav).getByRole("link", { name: /Artículos que me gustaron/ });
    expect(link).toHaveAttribute("href", "/deseos/me-gustan");
    expect(await within(link).findByText("2")).toBeInTheDocument();
  });

  it("lista los artículos a los que les di me gusta, cada uno con botón Eliminar", async () => {
    renderAt("/deseos/me-gustan");
    expect(screen.getByRole("heading", { name: "Artículos que me gustaron" })).toBeInTheDocument();
    const cards = await screen.findAllByTestId("liked-listing");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText("Guitarra")).toBeInTheDocument();
    expect(within(cards[0]).getByRole("button", { name: "Eliminar Guitarra de mis me gusta" })).toBeInTheDocument();
  });

  it("al escribir lo que busco sugiere publicaciones de mi ciudad que coinciden", async () => {
    renderAt("/deseos");
    fireEvent.change(screen.getByLabelText("Qué buscas"), { target: { value: "bici" } });
    const box = await screen.findByRole("region", { name: "Publicaciones que coinciden" }, { timeout: 2000 });
    expect(box).toHaveTextContent("Medellín, Colombia");
    expect(within(box).getByRole("link", { name: /Bicicleta de ruta/ })).toHaveAttribute("href", "/catalogo/s1");
    expect(fetchMock).toHaveBeenCalledWith("/api/wishlist/suggestions?q=bici&cityId=c-med", expect.anything());
  });

  it("si nada coincide no muestra sugerencias", async () => {
    renderAt("/deseos");
    fireEvent.change(screen.getByLabelText("Qué buscas"), { target: { value: "piano" } });
    await vi.waitFor(
      () =>
        expect(fetchMock).toHaveBeenCalledWith("/api/wishlist/suggestions?q=piano&cityId=c-med", expect.anything()),
      { timeout: 2000 }
    );
    expect(screen.queryByRole("region", { name: "Publicaciones que coinciden" })).not.toBeInTheDocument();
  });
});
