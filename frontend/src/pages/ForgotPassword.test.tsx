import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ForgotPassword } from "@/pages/ForgotPassword";
import { ResetPassword } from "@/pages/ResetPassword";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("Recuperar contraseña", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("pide el enlace y muestra el mensaje genérico", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, message: "Si el correo está registrado, te enviamos un enlace." }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <MemoryRouter>
        <ForgotPassword />
      </MemoryRouter>
    );
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar enlace" }));
    expect(await screen.findByRole("status")).toHaveTextContent("te enviamos un enlace");
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/forgot-password", expect.objectContaining({ method: "POST" }));
  });
});

describe("Restablecer contraseña", () => {
  afterEach(() => vi.unstubAllGlobals());

  const renderReset = (search: string) =>
    render(
      <MemoryRouter initialEntries={[`/restablecer-contrasena${search}`]}>
        <ResetPassword />
      </MemoryRouter>
    );

  it("sin token indica que el enlace no es válido", () => {
    renderReset("");
    expect(screen.getByText(/Este enlace no es válido/)).toBeInTheDocument();
  });

  it("valida que las contraseñas coincidan antes de enviar", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderReset("?token=abc");
    fireEvent.change(screen.getByLabelText("Contraseña nueva"), { target: { value: "clave-nueva-1" } });
    fireEvent.change(screen.getByLabelText("Repite la contraseña"), { target: { value: "otra-clave-2" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(screen.getByText("Las contraseñas no coinciden")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("envía el token y la nueva contraseña", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    renderReset("?token=abc");
    fireEvent.change(screen.getByLabelText("Contraseña nueva"), { target: { value: "clave-nueva-1" } });
    fireEvent.change(screen.getByLabelText("Repite la contraseña"), { target: { value: "clave-nueva-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Tu contraseña se cambió correctamente");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/reset-password",
      expect.objectContaining({ body: JSON.stringify({ token: "abc", password: "clave-nueva-1" }) })
    );
  });

  it("muestra el error del servidor con un enlace para pedir otro", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(json({ error: "El enlace no es válido o ya venció. Pide uno nuevo." }, 400)));
    renderReset("?token=abc");
    fireEvent.change(screen.getByLabelText("Contraseña nueva"), { target: { value: "clave-nueva-1" } });
    fireEvent.change(screen.getByLabelText("Repite la contraseña"), { target: { value: "clave-nueva-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar contraseña" }));
    expect(await screen.findByRole("link", { name: "Pedir enlace" })).toHaveAttribute("href", "/recuperar-contrasena");
  });
});
