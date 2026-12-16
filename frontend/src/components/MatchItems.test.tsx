import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { MatchItemsBanner, TradeBadge, matchItemsText } from "@/components/MatchItems";

const mine = { id: "a", title: "Bicicleta", imageUrl: null };
const theirs = { id: "b", title: "Cámara", imageUrl: null };

describe("matchItemsText", () => {
  it("muestra 'suyo ↔ mío'", () => {
    expect(matchItemsText({ myListing: mine, theirListing: theirs })).toBe("Cámara ↔ Bicicleta");
  });

  it("tolera artículos borrados", () => {
    expect(matchItemsText({ myListing: mine, theirListing: null })).toBe("Bicicleta");
    expect(matchItemsText({ myListing: null, theirListing: null })).toBeNull();
  });
});

describe("MatchItemsBanner", () => {
  it("enlaza cada artículo a su detalle y marca los borrados", () => {
    render(
      <MemoryRouter>
        <MatchItemsBanner match={{ myListing: mine, theirListing: null }} />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: /Bicicleta/ })).toHaveAttribute("href", "/catalogo/a");
    expect(screen.getByText("Artículo eliminado")).toBeInTheDocument();
  });
});

describe("Matches de trueques aceptados", () => {
  it("el banner muestra la fecha del trueque y qué recibes y entregas", () => {
    render(
      <MemoryRouter>
        <MatchItemsBanner match={{ myListing: mine, theirListing: theirs, tradedAt: "2026-12-16T15:30:00.000Z", tradePoints: null }} />
      </MemoryRouter>
    );
    expect(screen.getByText(/Trueque aceptado el/)).toBeInTheDocument();
    const time = screen.getByText(/^16 dic 2026, \d{2}:\d{2}$/);
    expect(time).toHaveAttribute("dateTime", "2026-12-16T15:30:00.000Z");
    expect(screen.getByText("Recibes")).toBeInTheDocument();
    expect(screen.getByText("Entregas")).toBeInTheDocument();
  });

  it("en un canje con puntos el lado sin artículo muestra los puntos", () => {
    const match = { myListing: null, theirListing: theirs, tradedAt: "2026-12-16T15:30:00.000Z", tradePoints: 40 };
    render(
      <MemoryRouter>
        <MatchItemsBanner match={match} />
      </MemoryRouter>
    );
    expect(screen.getByText("40 puntos")).toBeInTheDocument();
    expect(screen.queryByText("Artículo eliminado")).not.toBeInTheDocument();
    expect(matchItemsText(match)).toBe("Cámara ↔ 40 puntos");
  });

  it("TradeBadge indica trueque y su fecha", () => {
    render(<TradeBadge tradedAt="2026-12-16T15:30:00.000Z" />);
    expect(screen.getByText("Trueque")).toBeInTheDocument();
    expect(screen.getByText(/^16 dic 2026/).getAttribute("title")).toMatch(/^Trueque aceptado el /);
  });
});
