import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ListingImage } from "@/components/ListingImage";

describe("ListingImage", () => {
  it("muestra la foto cuando hay URL", () => {
    render(<ListingImage src="/uploads/listings/a.jpg" alt="Bicicleta" />);
    expect(screen.getByRole("img", { name: "Bicicleta" })).toHaveAttribute("src", "/uploads/listings/a.jpg");
  });

  it("muestra el marcador si no hay URL", () => {
    render(<ListingImage src={undefined} alt="Bicicleta" />);
    expect(screen.getByLabelText("Sin foto")).toBeInTheDocument();
  });

  it("cambia al marcador si la imagen no carga", () => {
    render(<ListingImage src="/uploads/listings/rota.jpg" alt="Bicicleta" />);
    fireEvent.error(screen.getByRole("img", { name: "Bicicleta" }));
    expect(screen.queryByRole("img", { name: "Bicicleta" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Sin foto")).toBeInTheDocument();
  });
});
