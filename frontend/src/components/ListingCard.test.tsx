import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { ListingCard } from "@/components/ListingCard";
import { makeListing } from "@/test/fixtures";
import type { Listing } from "@/types";

const renderCard = (listing: Listing) =>
  render(
    <MemoryRouter>
      <ListingCard listing={listing} />
    </MemoryRouter>
  );

describe("ListingCard", () => {
  it("enlaza al detalle y muestra foto, título y categoría", () => {
    renderCard(makeListing());
    expect(screen.getByRole("link")).toHaveAttribute("href", "/catalogo/l1");
    expect(screen.getByRole("img", { name: "Nintendo Switch" })).toBeInTheDocument();
    expect(screen.getByText("Videojuegos y consolas")).toBeInTheDocument();
  });

  it("muestra quién publica, el estado en estrellas, la bandera y la ciudad", () => {
    renderCard(makeListing());
    expect(screen.getByText("Lucía")).toBeInTheDocument();
    expect(screen.getByText("Casi nuevo")).toBeInTheDocument();
    expect(screen.getByText("4 de 5 estrellas")).toBeInTheDocument();
    expect(screen.getByLabelText("Colombia")).toBeInTheDocument();
    expect(screen.getByText(/Medellín/)).toBeInTheDocument();
  });

  it("muestra la fecha y hora de publicación con un <time> legible por máquinas", () => {
    const { container } = renderCard(makeListing({ createdAt: "2026-12-15T10:00:00.000Z" }));
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-12-15T10:00:00.000Z");
    expect(time?.textContent).toMatch(/^1[56] dic 2026, \d{2}:\d{2}$/);
  });

  it("muestra la distancia cuando viene del filtro por cercanía", () => {
    renderCard(makeListing({ distanceKm: 12 }));
    expect(screen.getByText(/Medellín · 12 km/)).toBeInTheDocument();
  });

  it("en servicios muestra 'Servicio' y la duración en vez del estado", () => {
    renderCard(makeListing({ listingType: "SERVICE", durationMinutes: 60 }));
    const link = screen.getByRole("link");
    expect(within(link).getByText("Servicio")).toBeInTheDocument();
    expect(within(link).getByText("60 min")).toBeInTheDocument();
    expect(within(link).queryByText(/de 5 estrellas/)).not.toBeInTheDocument();
  });

  it("muestra puntos si el trueque por puntos está habilitado", () => {
    renderCard(makeListing({ allowPoints: true, pointsValue: 25 }));
    expect(screen.getByText("25 pts")).toBeInTheDocument();
  });

  it("muestra el marcador si la publicación no tiene foto", () => {
    renderCard(makeListing({ images: [] }));
    expect(screen.getByLabelText("Sin foto")).toBeInTheDocument();
  });
});
