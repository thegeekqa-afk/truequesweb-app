import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { OfferCard } from "@/components/profile/OfferCard";
import type { Offer } from "@/types";

function makeOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    id: "o1",
    message: "¿Te interesa?",
    kind: "DIRECT",
    status: "PENDING",
    pointsAmount: null,
    moneyAmountCents: null,
    escrowStatus: "NONE",
    createdAt: "2026-12-16T15:30:00.000Z",
    respondedAt: null,
    listing: { id: "mine", title: "Mi bicicleta", images: [{ url: "/uploads/listings/bici.jpg" }] },
    sender: { id: "u2", name: "Beto" },
    counterListing: { id: "theirs", title: "Cámara réflex", images: [{ url: "/uploads/listings/camara.jpg" }] },
    ...overrides,
  };
}

const renderCard = (offer: Offer, direction: "received" | "sent" = "received", handlers = {}) =>
  render(
    <MemoryRouter>
      <ul>
        <OfferCard offer={offer} direction={direction} {...handlers} />
      </ul>
    </MemoryRouter>
  );

describe("OfferCard (propuestas del perfil)", () => {
  it("recibida: muestra la miniatura de lo que me ofrecen, enlazada a esa publicación", () => {
    renderCard(makeOffer());
    const img = screen.getByRole("img", { name: "Foto de Cámara réflex" });
    expect(img).toHaveAttribute("src", "/uploads/listings/camara.jpg");
    expect(img.closest("a")).toHaveAttribute("href", "/catalogo/theirs");
    expect(screen.getByText(/Beto ofrece/)).toHaveTextContent("Beto ofrece Cámara réflex");
  });

  it("muestra la fecha y hora de la propuesta", () => {
    renderCard(makeOffer());
    const time = screen.getByText(/^16 dic 2026, \d{2}:\d{2}$/);
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("dateTime", "2026-12-16T15:30:00.000Z");
    expect(time.getAttribute("title")).toMatch(/^Recibida el /);
  });

  it("propuesta con puntos: miniatura con la cantidad de puntos", () => {
    renderCard(makeOffer({ kind: "POINTS", pointsAmount: 120, counterListing: null }));
    expect(screen.getAllByText("120 pts").length).toBeGreaterThan(0);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("propuesta sin publicación a cambio: ícono de mensaje", () => {
    renderCard(makeOffer({ counterListing: null }));
    expect(screen.getByLabelText("Solo mensaje")).toBeInTheDocument();
  });

  it("pendiente: permite aceptar o rechazar", () => {
    const onAccept = vi.fn();
    const onReject = vi.fn();
    renderCard(makeOffer(), "received", { onAccept, onReject });
    fireEvent.click(screen.getByRole("button", { name: "Aceptar" }));
    fireEvent.click(screen.getByRole("button", { name: "Rechazar" }));
    expect(onAccept).toHaveBeenCalledWith("o1");
    expect(onReject).toHaveBeenCalledWith("o1");
  });

  it("respondida: muestra el estado en vez de botones", () => {
    renderCard(makeOffer({ status: "ACCEPTED" }), "received", { onAccept: vi.fn(), onReject: vi.fn() });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Aceptada")).toBeInTheDocument();
  });

  it("aceptada: enlaza al chat del trueque en Matches", () => {
    renderCard(makeOffer({ status: "ACCEPTED", match: { id: "m7" } }), "sent");
    expect(screen.getByRole("link", { name: /Ir al chat del trueque/ })).toHaveAttribute("href", "/matches/m7");
  });

  it("enviada: la miniatura es la publicación que pedí", () => {
    renderCard(makeOffer(), "sent");
    const card = screen.getByTestId("offer-card");
    expect(within(card).getByRole("img", { name: "Foto de Mi bicicleta" })).toBeInTheDocument();
    expect(within(card).getByText(/^16 dic 2026/).getAttribute("title")).toMatch(/^Enviada el /);
  });
});
