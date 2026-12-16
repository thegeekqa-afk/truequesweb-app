import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CategoryFilter } from "@/components/CategoryFilter";

const categories = [
  { id: "1", name: "Libros", slug: "libros" },
  { id: "2", name: "Mascotas", slug: "mascotas" },
];

describe("CategoryFilter", () => {
  it("lista 'Todas las categorías' más cada categoría", () => {
    render(<CategoryFilter categories={categories} active={null} onChange={() => {}} />);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Todas las categorías",
      "Libros",
      "Mascotas",
    ]);
  });

  it("emite el slug elegido y null al volver a 'Todas'", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<CategoryFilter categories={categories} active={null} onChange={onChange} />);
    const select = screen.getByRole("combobox", { name: "Categoría" });

    await userEvent.selectOptions(select, "mascotas");
    expect(onChange).toHaveBeenLastCalledWith("mascotas");

    rerender(<CategoryFilter categories={categories} active="mascotas" onChange={onChange} />);
    await userEvent.selectOptions(select, "");
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
