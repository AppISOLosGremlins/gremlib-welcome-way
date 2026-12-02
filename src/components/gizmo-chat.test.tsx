import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GizmoChat } from "./gizmo-chat";
const ask = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gizmo.functions", () => ({ askGizmo: ask }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, onClick }: { children: React.ReactNode; onClick: () => void }) => <a href="/libro/test" onClick={onClick}>{children}</a> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("Gizmo interaction", () => {
  it("opens a dialog, sends a message and preserves the conversation on close", async () => {
    ask.mockResolvedValue({ ok: true, reply: { text: "¿Qué género te gusta?", books: [], suggestions: ["Fantasía"] } });
    render(<GizmoChat />);
    fireEvent.click(screen.getByRole("button", { name: /Hablar con Gizmo/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Recomiéndame un libro" }));
    await screen.findByText("¿Qué género te gusta?");
    fireEvent.click(screen.getByRole("button", { name: "Cerrar chat de Gizmo" }));
    fireEvent.click(screen.getByRole("button", { name: /Hablar con Gizmo/ }));
    expect(screen.getByText("¿Qué género te gusta?")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fantasía" }));
    await waitFor(() => expect(ask).toHaveBeenCalledTimes(2));
    expect(ask.mock.calls[1]?.[0].data.messages).toHaveLength(3);
  });
  it("retries the same failed message without duplicating turns", async () => {
    ask.mockResolvedValueOnce({ ok: false, error: "Cuota agotada" }).mockResolvedValueOnce({ ok: true, reply: { text: "Hola lector", books: [], suggestions: [] } });
    render(<GizmoChat />);
    fireEvent.click(screen.getByRole("button", { name: /Hablar con Gizmo/ }));
    fireEvent.click(screen.getByRole("button", { name: "Recomiéndame un libro" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await screen.findByText("Hola lector");
    expect(ask.mock.calls[1]?.[0].data.messages).toHaveLength(1);
    expect(screen.getAllByText("Recomiéndame un libro")).toHaveLength(1);
  });
});
