import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MyListings } from "@/components/profile/MyListings";
import { makeListing } from "@/test/fixtures";

const listings = [
  makeListing({ id: "a", title: "Bicicleta" }),
  makeListing({ id: "b", title: "Cámara", status: "TRADED" }),
];

const renderList = (onDeleted = vi.fn()) =>
  render(
    <MemoryRouter>
      <MyListings listings={listings} onDeleted={onDeleted} />
    </MemoryRouter>
  );

describe("MyListings (perfil)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("enlaza a editar cada publicación (salvo las ya intercambiadas)", () => {
    renderList();
    expect(screen.getByRole("link", { name: "Editar Bicicleta" })).toHaveAttribute("href", "/editar/a");
    expect(screen.queryByRole("link", { name: "Editar Cámara" })).not.toBeInTheDocument();
    expect(screen.getByText("Intercambiada")).toBeInTheDocument();
  });

  it("pide confirmación antes de borrar y se puede cancelar", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Borrar Bicicleta" }));
    expect(screen.getByRole("alertdialog", { name: "Confirmar borrado de Bicicleta" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("al confirmar llama a DELETE y avisa para recargar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } })
    );
    vi.stubGlobal("fetch", fetchMock);
    const onDeleted = vi.fn();
    renderList(onDeleted);
    fireEvent.click(screen.getByRole("button", { name: "Borrar Bicicleta" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, borrar" }));
    await waitFor(() => expect(onDeleted).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledWith("/api/listings/a", expect.objectContaining({ method: "DELETE" }));
  });

  it("muestra el error si el borrado falla", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "No puedes borrar una publicación que no es tuya" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        })
      )
    );
    renderList();
    fireEvent.click(screen.getByRole("button", { name: "Borrar Bicicleta" }));
    fireEvent.click(screen.getByRole("button", { name: "Sí, borrar" }));
    expect(await screen.findByText("No puedes borrar una publicación que no es tuya")).toBeInTheDocument();
  });

  it("sin publicaciones invita a crear la primera", () => {
    render(
      <MemoryRouter>
        <MyListings listings={[]} onDeleted={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "Crea la primera" })).toHaveAttribute("href", "/publicar");
  });
});
