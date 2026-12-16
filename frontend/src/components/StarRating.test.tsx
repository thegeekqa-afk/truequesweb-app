import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ConditionStars, StarRatingInput } from "@/components/StarRating";

describe("ConditionStars", () => {
  it("muestra la etiqueta y el texto accesible", () => {
    render(<ConditionStars condition="FAIR" />);
    expect(screen.getByText("Aceptable")).toBeInTheDocument();
    expect(screen.getByText("2 de 5 estrellas")).toBeInTheDocument();
  });

  it("puede ocultar la etiqueta", () => {
    render(<ConditionStars condition="NEW" showLabel={false} />);
    expect(screen.queryByText("Nuevo")).not.toBeInTheDocument();
    expect(screen.getByText("5 de 5 estrellas")).toBeInTheDocument();
  });
});

describe("StarRatingInput", () => {
  it("ofrece 5 opciones y una ayuda cuando no hay selección", () => {
    render(<StarRatingInput value={null} onChange={() => {}} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
    expect(screen.getByText(/Elige de 1 \(malo\) a 5 \(nuevo\)/)).toBeInTheDocument();
  });

  it.each([
    [1, "POOR"],
    [3, "GOOD"],
    [5, "NEW"],
  ])("al pulsar %i estrellas emite %s", async (stars, condition) => {
    const onChange = vi.fn();
    render(<StarRatingInput value={null} onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: new RegExp(`^${stars} estrella`) }));
    expect(onChange).toHaveBeenCalledWith(condition);
  });

  it("marca la opción seleccionada y muestra su etiqueta", () => {
    render(<StarRatingInput value="LIKE_NEW" onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: /^4 estrellas/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Casi nuevo")).toBeInTheDocument();
  });

  it("previsualiza la etiqueta al pasar el mouse", async () => {
    render(<StarRatingInput value={null} onChange={() => {}} />);
    await userEvent.hover(screen.getByRole("radio", { name: /^2 estrellas/ }));
    expect(screen.getByText("Aceptable")).toBeInTheDocument();
  });
});
