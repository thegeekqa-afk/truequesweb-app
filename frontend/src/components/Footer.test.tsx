import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Footer } from "@/components/Footer";

describe("Footer", () => {
  it("muestra el copyright de geekqa.net con el año actual", () => {
    render(<Footer />);
    expect(screen.getByText(/Sitio de prácticas para cursos de Udemy/)).toHaveTextContent(
      `© ${new Date().getFullYear()} geekqa.net`
    );
    expect(screen.getByRole("link", { name: "geekqa.net" })).toHaveAttribute("rel", "noopener noreferrer");
  });
});
