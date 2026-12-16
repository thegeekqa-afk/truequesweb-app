import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FEATURED_COUNT, Home } from "@/pages/Home";
import { makeListing } from "@/test/fixtures";

function mockListings(count: number, total: number) {
  const items = Array.from({ length: count }, (_, i) => makeListing({ id: `l${i}`, title: `Artículo ${i}` }));
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify({ items, total, page: 1, pageSize: FEATURED_COUNT }), {
      headers: { "content-type": "application/json" },
    })
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const renderHome = () =>
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>
  );

describe("Home", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("pide las 20 publicaciones más recientes", async () => {
    const fetchMock = mockListings(20, 40);
    renderHome();
    await screen.findByText("Artículo 0");
    expect(FEATURED_COUNT).toBe(20);
    expect(fetchMock).toHaveBeenCalledWith("/api/listings?page=1&pageSize=20", expect.anything());
  });

  it("muestra las 20 destacadas y el contador total de publicaciones", async () => {
    mockListings(20, 12345);
    renderHome();
    expect(await screen.findByText("Artículo 19")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Artículo \d+/ })).toHaveLength(20);
    expect(screen.getByText("publicaciones disponibles")).toBeInTheDocument();
    expect(screen.getByLabelText("12.345")).toBeInTheDocument();
  });

  it("usa singular con una sola publicación", async () => {
    mockListings(1, 1);
    renderHome();
    expect(await screen.findByText("publicación disponible")).toBeInTheDocument();
  });

  it("con más de 20 publicaciones muestra el paginador y pide la página elegida", async () => {
    const fetchMock = mockListings(20, 45);
    renderHome();
    const nav = await screen.findByRole("navigation", { name: "Paginación de publicaciones" });
    expect(nav).toHaveTextContent("Página 1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Página 2" }));
    await vi.waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/listings?page=2&pageSize=20", expect.anything())
    );
  });

  it("con 20 o menos no muestra paginador", async () => {
    mockListings(20, 20);
    renderHome();
    await screen.findByText("Artículo 0");
    expect(screen.queryByRole("navigation", { name: "Paginación de publicaciones" })).not.toBeInTheDocument();
  });
});
