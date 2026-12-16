import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PAGE_SIZE, Pagination, pageCount, pageNumbers, paginate } from "@/components/Pagination";

describe("Pagination", () => {
  it("usa 20 por página", () => {
    expect(PAGE_SIZE).toBe(20);
    expect(pageCount(0)).toBe(1);
    expect(pageCount(20)).toBe(1);
    expect(pageCount(21)).toBe(2);
    expect(paginate(Array.from({ length: 45 }, (_, i) => i), 3)).toEqual([40, 41, 42, 43, 44]);
  });

  it("resume páginas lejanas con puntos suspensivos", () => {
    expect(pageNumbers(1, 3)).toEqual([1, 2, 3]);
    expect(pageNumbers(5, 10)).toEqual([1, "…", 4, 5, 6, "…", 10]);
  });

  it("no se muestra con 20 elementos o menos", () => {
    const { container } = render(<Pagination page={1} total={20} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("marca la página actual y avisa al cambiar", () => {
    const onChange = vi.fn();
    render(<Pagination page={2} total={50} onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Página 2" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));
    fireEvent.click(screen.getByRole("button", { name: "Página anterior" }));
    expect(onChange.mock.calls).toEqual([[3], [1]]);
    expect(screen.getByText(/Página 2 de 3/)).toBeInTheDocument();
  });

  it("deshabilita anterior en la primera página y siguiente en la última", () => {
    const { rerender } = render(<Pagination page={1} total={50} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Página anterior" })).toBeDisabled();
    rerender(<Pagination page={3} total={50} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Página siguiente" })).toBeDisabled();
  });
});
