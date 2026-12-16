import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { MatchCelebration, type CelebrationMatch } from "@/components/MatchCelebration";

const match: CelebrationMatch = {
  id: "m1",
  myListing: { id: "a", title: "Bicicleta de carretera", imageUrl: "/uploads/listings/bici.jpg" },
  theirListing: { id: "b", title: "Cámara instantánea", imageUrl: null },
};

const renderOverlay = (m: CelebrationMatch | null, onClose = vi.fn()) => {
  render(
    <MemoryRouter>
      <MatchCelebration match={m} onClose={onClose} />
    </MemoryRouter>
  );
  return onClose;
};

describe("MatchCelebration", () => {
  it("no muestra nada sin match", () => {
    renderOverlay(null);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("muestra los dos artículos y enlaza al chat", () => {
    renderOverlay(match);
    const dialog = screen.getByRole("dialog", { name: "¡Es un match!" });
    expect(dialog).toHaveTextContent("Cámara instantánea");
    expect(dialog).toHaveTextContent("Bicicleta de carretera");
    expect(screen.getByRole("link", { name: /Ir al chat/ })).toHaveAttribute("href", "/matches/m1");
  });

  it("se cierra con el botón, con 'Seguir explorando' y con Escape", async () => {
    const onClose = renderOverlay(match);
    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    await userEvent.click(screen.getByRole("button", { name: "Seguir explorando" }));
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
