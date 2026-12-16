import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CreateListing } from "@/pages/CreateListing";

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn(async (url: string) => {
    if (url === "/api/categories") return json([{ id: "c1", name: "Hogar", slug: "hogar" }]);
    if (url === "/api/cities") return json([]);
    return json({});
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const renderForm = () =>
  render(
    <MemoryRouter initialEntries={["/publicar"]}>
      <Routes>
        <Route path="/publicar" element={<CreateListing />} />
      </Routes>
    </MemoryRouter>
  );

describe("Publicar", () => {
  it("explica que los campos con * son obligatorios y la descripción es opcional", () => {
    renderForm();
    expect(screen.getByTestId("required-legend")).toHaveTextContent("Los campos marcados con * son obligatorios.");
    expect(screen.getByText("Título").parentElement).toHaveTextContent("Título*");
    expect(screen.getByLabelText(/Descripción/)).not.toBeRequired();
    expect(screen.getByText("(opcional)")).toBeInTheDocument();
  });

  it("al publicar vacío marca cada campo obligatorio con su mensaje y no envía nada", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByText("Escribe un título")).toBeInTheDocument();
    for (const msg of [
      "Cuéntanos qué buscas a cambio",
      "Elige una categoría",
      "Indica el estado del artículo con las estrellas",
      "Selecciona el país",
      "Escribe la ciudad (mínimo 2 letras)",
      "Agrega una foto del artículo o servicio",
    ]) {
      expect(screen.getByText(msg, { selector: "[role=alert]" })).toBeInTheDocument();
    }
    expect(screen.queryByText(/descripción/i, { selector: "[role=alert]" })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Título/)).toHaveAttribute("aria-invalid", "true");
    expect(fetchMock).not.toHaveBeenCalledWith("/api/listings", expect.anything());
  });

  it("el mensaje de un campo desaparece al corregirlo", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await screen.findByText("Escribe un título");
    fireEvent.change(screen.getByLabelText(/^Título/), { target: { value: "Lámpara" } });
    expect(screen.queryByText("Escribe un título")).not.toBeInTheDocument();
    expect(screen.getByText("Cuéntanos qué buscas a cambio")).toBeInTheDocument();
  });
});
