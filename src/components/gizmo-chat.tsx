import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import { BookOpen, LoaderCircle, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import gremlibPeek from "@/assets/gremlib-peek.png.asset.json";
import { askGizmo } from "@/lib/gizmo.functions";
import { useDialogViewport } from "@/hooks/use-dialog-viewport";
import type { GizmoReply } from "@/lib/gizmo";

type Message = { role: "user" | "model"; text: string; reply?: GizmoReply };
const starters = ["Recomiéndame un libro", "¿Cuáles son los mejor valorados?", "Busco un libro por menos de 20 €", "¿Cómo publico una reseña?"];
const money = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

export function GizmoChat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState<Message[] | null>(null);
  const viewportStyle = useDialogViewport(open);
  const viewport = useRef<HTMLDivElement>(null);
  const pending = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (viewport.current) viewport.current.scrollTop = viewport.current.scrollHeight; }, [messages, busy, error, open]);

  async function send(text: string, retry?: Message[]) {
    if (pending.current || !text.trim()) return;
    pending.current = true;
    const next: Message[] = retry ?? [...messages, { role: "user", text: text.trim().slice(0, 1000) }];
    setMessages(next); setDraft(""); setBusy(true); setError(""); setFailed(null);
    let history = next.slice(-15).map(m => ({ role: m.role, text: m.text }));
    while (history.reduce((sum, m) => sum + m.text.length, 0) > 24000) history = history.slice(2);
    try {
      const result = await askGizmo({ data: { messages: history } });
      if (!alive.current) return;
      if (!result.ok) { setError(result.error); setFailed(next); return; }
      setMessages([...next, { role: "model", text: result.reply.text, reply: result.reply }]);
    } catch {
      if (alive.current) { setError("No se ha podido enviar el mensaje. Comprueba tu conexión y que sigues conectado a tu cuenta."); setFailed(next); }
    } finally { pending.current = false; if (alive.current) setBusy(false); }
  }
  function discardFailed() {
    if (failed) { setDraft(failed.at(-1)?.text ?? ""); setMessages(failed.slice(0, -1)); }
    setFailed(null); setError("");
  }
  const suggestions = messages.at(-1)?.reply?.suggestions ?? [];
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Trigger asChild><button type="button" className="member-peek" aria-label="Hablar con Gizmo, tu asistente de libros"><img src={gremlibPeek.url} alt="" /></button></Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="gizmo-overlay" />
      <Dialog.Content className="gizmo-panel" style={viewportStyle} onOpenAutoFocus={event => {
        // Avoid opening the mobile keyboard before the user chooses to type.
        event.preventDefault(); document.getElementById("gizmo-heading")?.focus();
      }}>
        <header className="gizmo-header">
          <div className="gizmo-avatar" aria-hidden="true"><img src={gremlibPeek.url} alt="" /></div>
          <div><Dialog.Title id="gizmo-heading" tabIndex={-1}>Gizmo <Sparkles size={16} aria-hidden="true" /></Dialog.Title><Dialog.Description>Tu gremlin librero · Asistente IA</Dialog.Description></div>
          <Dialog.Close asChild><Button variant="ghost" size="icon" aria-label="Cerrar chat de Gizmo"><X /></Button></Dialog.Close>
        </header>
        <div className="gizmo-toolbar"><span>Solo nuestro catálogo</span><Button variant="ghost" size="sm" disabled={busy || messages.length === 0} onClick={() => { setMessages([]); setError(""); setFailed(null); setDraft(""); }}>Nueva conversación</Button></div>
        <div className="gizmo-messages" ref={viewport} role="log" aria-label="Conversación con Gizmo" aria-live="polite" aria-relevant="additions" aria-busy={busy}>
          {messages.length === 0 && <div className="gizmo-welcome"><BookOpen aria-hidden="true" /><h2>¿Qué te apetece leer?</h2><p>Soy Gizmo. Cuéntame qué te gusta y buscaré entre los libros de Gremlib. También puedo ayudarte a utilizar la app.</p><div className="gizmo-suggestions">{starters.map(s => <button key={s} onClick={() => void send(s)}>{s}</button>)}</div></div>}
          {messages.map((m, i) => <article key={i} className={`gizmo-message gizmo-message-${m.role}`}><span className="gizmo-speaker">{m.role === "user" ? "Tú" : "Gizmo"}</span><p>{m.text}</p>
            {m.reply?.books.map(book => <div className="gizmo-book" key={book.id}>
              <BookOpen aria-hidden="true" /><div><strong>{book.title}</strong><p>{book.author}</p><p>{money.format(book.price)} · {book.stock > 0 ? `${book.stock} disponibles` : "Sin existencias"}</p><p>{book.average === null ? "Sin valoraciones" : `${book.average.toLocaleString("es-ES")} / 5 · ${book.reviewCount} valoraciones`}</p>
              <Button variant="outline" size="sm" asChild><Link to="/libro/$bookId" params={{ bookId: book.id }} onClick={() => setOpen(false)}>Ver libro<span className="sr-only">: {book.title}</span></Link></Button></div>
            </div>)}
          </article>)}
          {busy && <p className="gizmo-working" role="status"><LoaderCircle className="animate-spin motion-reduce:animate-none" aria-hidden="true" size={18} /> Gizmo está consultando…</p>}
        {error && <div className="gizmo-error"><p role="alert">{error}</p><div><Button variant="outline" size="sm" onClick={() => failed && void send(failed.at(-1)?.text ?? "", failed)}>Reintentar</Button><Button variant="ghost" size="sm" onClick={discardFailed}>Editar mensaje</Button></div></div>}
        {!busy && !failed && suggestions.length > 0 && <div className="gizmo-suggestions gizmo-followups">{suggestions.map((s, i) => <button key={i} onClick={() => void send(s)}>{s}</button>)}</div>}
        </div>
        <form className="gizmo-composer" onSubmit={event => { event.preventDefault(); void send(draft); }}>
          <label htmlFor="gizmo-input" className="sr-only">Mensaje para Gizmo</label>
          <textarea id="gizmo-input" rows={2} maxLength={1000} value={draft} disabled={busy || !!failed} placeholder="Pregúntame por tu próxima lectura…" onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (!failed) void send(draft); } }} />
          <Button type="submit" size="icon" disabled={busy || !!failed || !draft.trim()} aria-label="Enviar mensaje"><Send /></Button>
          <p>Consulta con IA de Google. No compartas datos personales. Comprueba los detalles en la ficha.</p>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
