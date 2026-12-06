import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookScanner } from "./book-scanner";
const mocks = vi.hoisted(() => ({ navigate: vi.fn(), decode: vi.fn(), stop: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mocks.navigate }));
vi.mock("@zxing/browser", () => ({ BrowserMultiFormatReader: class { decodeFromStream = mocks.decode; } }));
const book = { id: "book", title: "Padre rico, padre pobre", author: "Robert", isbn: "9788466373005", genre: "Ensayo", price: 11.95, format: "Tapa blanda" };
function open() { render(<BookScanner books={[book]} />); fireEvent.click(screen.getByRole("button", { name: "Escanear libro" })); }
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); });
describe("book scanner", () => {
  it("opens the matching edition from manual input", async () => {
    mocks.navigate.mockResolvedValue(undefined); open();
    fireEvent.change(screen.getByLabelText("También puedes escribir el ISBN"), { target: { value: "978-84-663-7300-5" } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar ISBN" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/libro/$bookId", params: { bookId: "book" } }));
  });
  it("reports a missing edition without navigating", () => {
    open(); fireEvent.change(screen.getByLabelText("También puedes escribir el ISBN"), { target: { value: "9788408268130" } });
    fireEvent.click(screen.getByRole("button", { name: "Buscar ISBN" }));
    expect(screen.getByRole("status")).toHaveTextContent("no encontramos esta edición"); expect(mocks.navigate).not.toHaveBeenCalled();
  });
  it("offers manual entry when camera permission is denied", async () => {
    vi.stubGlobal("isSecureContext", true);
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: vi.fn().mockRejectedValue(new DOMException("Denied", "NotAllowedError")) } });
    open(); fireEvent.click(screen.getByRole("button", { name: "Activar cámara" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("No tenemos permiso"));
    expect(screen.getByLabelText("También puedes escribir el ISBN")).toBeEnabled();
  });
  it("stops a stream granted after the dialog was already closed", async () => {
    let grant: ((stream: unknown) => void) | undefined;
    const getUserMedia = vi.fn(() => new Promise(resolve => { grant = resolve; }));
    vi.stubGlobal("isSecureContext", true); vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    open(); fireEvent.click(screen.getByRole("button", { name: "Activar cámara" }));
    await waitFor(() => expect(getUserMedia).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Cerrar escáner" }));
    grant?.({ getTracks: () => [{ stop: mocks.stop }] });
    await waitFor(() => expect(mocks.stop).toHaveBeenCalled());
    expect(mocks.decode).not.toHaveBeenCalled();
  });
});
