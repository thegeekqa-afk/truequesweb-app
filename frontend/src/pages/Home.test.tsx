import { render, screen } from "@testing-library/react";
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

  it("pide las 15 publicaciones más recientes", async () => {
    const fetchMock = mockListings(15, 40);
    renderHome();
    await screen.findByText("Artículo 0");
    expect(FEATURED_COUNT).toBe(15);
    expect(fetchMock).toHaveBeenCalledWith("/api/listings?page=1&pageSize=15", expect.anything());
  });

  it("muestra las 15 destacadas y el contador total de publicaciones", async () => {
    mockListings(15, 12345);
    renderHome();
    expect(await screen.findByText("Artículo 14")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Artículo \d+/ })).toHaveLength(15);
    expect(screen.getByText("publicaciones disponibles")).toBeInTheDocument();
    expect(screen.getByLabelText("12.345")).toBeInTheDocument();
  });

  it("usa singular con una sola publicación", async () => {
    mockListings(1, 1);
    renderHome();
    expect(await screen.findByText("publicación disponible")).toBeInTheDocument();
  });
});
