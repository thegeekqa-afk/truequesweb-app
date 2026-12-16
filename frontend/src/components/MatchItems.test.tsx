import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { MatchItemsBanner, matchItemsText } from "@/components/MatchItems";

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
