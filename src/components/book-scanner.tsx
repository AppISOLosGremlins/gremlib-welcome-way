import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Camera, ScanBarcode, X } from "lucide-react";
import * as Dialog from "@radix-ui/react-dialog";
import type { IScannerControls } from "@zxing/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { matchBookIsbn, normalizeIsbn } from "@/lib/isbn";
import { useDialogViewport } from "@/hooks/use-dialog-viewport";
import type { CatalogBook } from "@/lib/catalog-search";

export function cameraError(error: unknown) {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "No tenemos permiso para usar la cámara. Puedes habilitarlo en tu navegador o escribir el ISBN.";
  if (name === "NotFoundError" || name === "OverconstrainedError") return "No se ha encontrado una cámara disponible. Puedes escribir el ISBN.";
  if (name === "NotReadableError") return "La cámara está ocupada o no se puede abrir. Cierra otras aplicaciones o escribe el ISBN.";
  return "No se ha podido iniciar la cámara. Puedes reintentarlo o escribir el ISBN.";
}

/** Own the stream so closing during a pending permission request also stops it. */
function ScannerCamera({ onRead, onError }: { onRead: (value: string) => void; onError: (message: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    let controls: IScannerControls | undefined;
    let detected = false;
    const stop = () => { controls?.stop(); stream?.getTracks().forEach(track => track.stop()); };
    const hide = () => { if (document.hidden) { cancelled = true; stop(); onError("La cámara se ha pausado al salir de esta pantalla. Pulsa Activar cámara para continuar."); } };
    document.addEventListener("visibilitychange", hide);
    async function start() {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          onError("La cámara necesita HTTPS y un navegador compatible. Abre la web publicada o escribe el ISBN."); return;
        }
        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([import("@zxing/browser"), import("@zxing/library")]);
        if (cancelled) return;
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (cancelled || !video.current) { stop(); return; }
        const hints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.QR_CODE]]]);
        const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 200, delayBetweenScanSuccess: 1000 });
        controls = await reader.decodeFromStream(stream, video.current, (result, _error, scanner) => {
          if (!result || cancelled || detected) return;
          detected = true; scanner.stop(); stream?.getTracks().forEach(track => track.stop());
          onRead(result.getText());
        });
        if (cancelled || detected) { stop(); return; }
        setReady(true);
      } catch (error) { stop(); if (!cancelled) onError(cameraError(error)); }
    }
    void start();
    return () => { cancelled = true; stop(); document.removeEventListener("visibilitychange", hide); };
  }, [onRead, onError]);
  return <div className="scanner-camera"><div className="scanner-viewfinder"><video ref={video} muted autoPlay playsInline aria-label="Vista previa de la cámara para leer el código" /><div className="scanner-guide" aria-hidden="true" /></div><p role="status">{ready ? "Centra el código completo y mantén el móvil quieto." : "Preparando la cámara…"}</p></div>;
}

export function BookScanner({ books }: { books: CatalogBook[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(false);
  const [isbn, setIsbn] = useState("");
  const [message, setMessage] = useState("");
  const [found, setFound] = useState<CatalogBook[]>([]);
  const navigate = useNavigate();
  const viewportStyle = useDialogViewport(open);
  const booksRef = useRef(books);
  booksRef.current = books;
  const onError = useCallback((text: string) => { setActive(false); setMessage(text); }, []);
  const onRead = useCallback((raw: string) => {
    setActive(false); setFound([]);
    const code = normalizeIsbn(raw);
    if (!code) { setMessage("El código no es un ISBN válido. Escanea el código de barras del libro o escribe sus 10 o 13 caracteres."); return; }
    setIsbn(code);
    const matches = matchBookIsbn(booksRef.current, code);
    if (!matches.length) { setMessage(`ISBN ${code}: no encontramos esta edición en el catálogo. Comprueba los números de tu ejemplar; otras ediciones pueden tener otro ISBN.`); return; }
    if (matches.length > 1) { setFound(matches); setMessage("Hay varias fichas para este ISBN. Elige el libro que buscas."); return; }
    const book = matches[0];
    if (!book) return;
    setMessage(`Libro encontrado: ${book.title}. Abriendo ficha…`);
    void navigate({ to: "/libro/$bookId", params: { bookId: book.id } }).then(() => setOpen(false)).catch(() => {
      setFound(matches); setMessage("Libro encontrado, pero no se ha podido abrir su ficha. Inténtalo de nuevo.");
    });
  }, [navigate]);
  return <Dialog.Root open={open} onOpenChange={value => { setOpen(value); setActive(false); if (value) { setMessage(""); setFound([]); setIsbn(""); } }}>
    <Dialog.Trigger asChild><Button variant="outline" className="catalog-scan-trigger"><ScanBarcode aria-hidden="true" />Escanear libro</Button></Dialog.Trigger>
    <Dialog.Portal><Dialog.Overlay className="scanner-overlay" /><Dialog.Content className="scanner-panel" style={viewportStyle} onOpenAutoFocus={event => { event.preventDefault(); document.getElementById("scanner-heading")?.focus(); }}>
      <div className="scanner-heading"><Dialog.Title id="scanner-heading" tabIndex={-1}>Escanear un libro</Dialog.Title><Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Cerrar escáner"><X /></Button></Dialog.Close></div>
      <div className="scanner-body">
      <Dialog.Description>Busca el código de barras de la contraportada. Abriremos la ficha de esa edición en Gremlib.</Dialog.Description>
      <div className="scanner-layout"><section className="scanner-capture" aria-label="Lectura con cámara">
      {active ? <ScannerCamera onRead={onRead} onError={onError} /> : <div className="scanner-placeholder"><ScanBarcode aria-hidden="true" /><p>Acerca el código a la cámara con buena luz y sin reflejos.</p></div>}
      <Button variant={active ? "outline" : "default"} onClick={() => { setMessage(""); setFound([]); setActive(value => !value); }}><Camera aria-hidden="true" />{active ? "Detener cámara" : "Activar cámara"}</Button>
      </section><div className="scanner-alternative">
      {message && <p className="scanner-message" role="status">{message}</p>}
      {found.map(book => <Button key={book.id} variant="outline" onClick={() => void navigate({ to: "/libro/$bookId", params: { bookId: book.id } }).then(() => setOpen(false)).catch(() => setMessage("No se ha podido abrir la ficha. Comprueba la conexión."))}>{book.title}</Button>)}
      <form className="scanner-manual" onSubmit={event => { event.preventDefault(); onRead(isbn); }}><label htmlFor="scanner-isbn">También puedes escribir el ISBN</label><Input id="scanner-isbn" value={isbn} maxLength={32} placeholder="978…" autoComplete="off" onChange={event => setIsbn(event.target.value)} /><Button type="submit" variant="outline" disabled={!isbn.trim()}>Buscar ISBN</Button></form>
      </div></div>
      <p className="scanner-privacy">La imagen se procesa en tu dispositivo; no se guarda ni se envía al servidor. Puedes cerrar el escáner en cualquier momento.</p>
      </div>
    </Dialog.Content></Dialog.Portal>
  </Dialog.Root>;
}
