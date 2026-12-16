import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOTIFICATIONS_CHANGED_EVENT, NotificationBell } from "@/components/NotificationBell";

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

const notifications = [
  { id: "n1", type: "CHAT_MESSAGE", message: 'Beto te escribió: "Hola"', link: "/matches/m1", read: false, createdAt: "2026-12-16T15:03:00.000Z" },
  { id: "n2", type: "CHAT_MESSAGE", message: 'Beto te escribió: "¿Sigue disponible?"', link: "/matches/m1", read: false, createdAt: "2026-12-16T15:02:00.000Z" },
  { id: "n3", type: "OFFER_RECEIVED", message: 'Ana te propuso un trueque por "Bici".', link: "/perfil/recibidas", read: false, createdAt: "2026-12-16T15:01:00.000Z" },
  { id: "n4", type: "MATCH_FOUND", message: "¡Tienes un match con Ana!", link: "/matches/m2", read: true, createdAt: "2026-12-15T10:00:00.000Z" },
];

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  fetchMock = vi.fn(async (url: string) => (url === "/api/notifications" ? json(notifications) : json({ ok: true })));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

const renderBell = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<NotificationBell />} />
        <Route path="/matches/:id" element={<p>chat abierto</p>} />
      </Routes>
    </MemoryRouter>
  );

describe("NotificationBell", () => {
  it("el contador muestra cuántas hay sin leer", async () => {
    renderBell();
    expect(await screen.findByTestId("notifications-badge")).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: "Notificaciones (3 sin leer)" })).toBeInTheDocument();
  });

  it("lista todas las notificaciones (aunque sean del mismo chat), con tipo y fecha", async () => {
    renderBell();
    await screen.findByTestId("notifications-badge");
    fireEvent.click(screen.getByRole("button", { name: /Notificaciones/ }));
    const panel = screen.getByRole("dialog", { name: "Notificaciones" });
    const items = within(panel).getAllByTestId("notification");
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('Beto te escribió: "Hola"');
    expect(items[1]).toHaveTextContent("¿Sigue disponible?");
    expect(within(panel).getAllByText("Mensaje nuevo")).toHaveLength(2);
    expect(within(panel).getByText("Propuesta recibida")).toBeInTheDocument();
    expect(within(panel).getByText("Nuevo match")).toBeInTheDocument();
    expect(within(items[0]).getByText(/^16 dic 2026, \d{2}:\d{2}$/)).toBeInTheDocument();
    expect(within(panel).getAllByLabelText("Sin leer")).toHaveLength(3);
  });

  it("abrir una notificación la marca leída y lleva a su destino", async () => {
    renderBell();
    await screen.findByTestId("notifications-badge");
    fireEvent.click(screen.getByRole("button", { name: /Notificaciones/ }));
    fireEvent.click(screen.getAllByTestId("notification")[0]);
    expect(await screen.findByText("chat abierto")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/notifications/n1/read", expect.objectContaining({ method: "POST" }));
  });

  it("marcar todas como leídas vacía el contador", async () => {
    renderBell();
    await screen.findByTestId("notifications-badge");
    fireEvent.click(screen.getByRole("button", { name: /Notificaciones/ }));
    fireEvent.click(screen.getByRole("button", { name: /Marcar leídas/ }));
    await waitFor(() => expect(screen.queryByTestId("notifications-badge")).not.toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith("/api/notifications/read-all", expect.objectContaining({ method: "POST" }));
  });

  it("se actualiza al momento cuando otra pantalla avisa un cambio", async () => {
    renderBell();
    await screen.findByTestId("notifications-badge");
    const calls = fetchMock.mock.calls.length;
    window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
    await waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(calls));
  });

  it("sin notificaciones lo indica", async () => {
    fetchMock.mockImplementation(async () => json([]));
    renderBell();
    fireEvent.click(screen.getByRole("button", { name: "Notificaciones" }));
    expect(await screen.findByText("Sin notificaciones todavía.")).toBeInTheDocument();
  });
});
