import { z } from "zod";

export const gizmoRequest = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "model"]), text: z.string().trim().min(1).max(4000) })).min(1).max(16),
}).superRefine(({ messages }, ctx) => {
  if (messages[0]?.role !== "user" || messages.at(-1)?.role !== "user" || messages.some((m, i) => i > 0 && m.role === messages[i - 1]?.role))
    ctx.addIssue({ code: "custom", message: "Conversación inválida." });
  if (messages.reduce((n, m) => n + m.text.length, 0) > 24000)
    ctx.addIssue({ code: "custom", message: "Inicia una nueva conversación." });
});
export const gizmoAnswer = z.object({ text: z.string().trim().min(1).max(4000), bookIds: z.array(z.string().uuid()).max(4), suggestions: z.array(z.string().trim().min(1).max(120)).max(3) });
export type GizmoBook = { id: string; title: string; author: string; genre: string; description: string; price: number; stock: number; average: number | null; reviewCount: number };
export type GizmoReply = { text: string; books: GizmoBook[]; suggestions: string[] };
export type GizmoResult = { ok: true; reply: GizmoReply } | { ok: false; error: string };

export function withRatings<T extends { id: string }>(books: T[], reviews: { book_id: string; rating: number }[]) {
  const ratings = new Map<string, { sum: number; count: number }>();
  for (const review of reviews) {
    const current = ratings.get(review.book_id) ?? { sum: 0, count: 0 };
    current.sum += review.rating; current.count++;
    ratings.set(review.book_id, current);
  }
  return books.map(book => {
    const rating = ratings.get(book.id);
    return { ...book, average: rating ? Math.round(rating.sum / rating.count * 100) / 100 : null, reviewCount: rating?.count ?? 0 };
  });
}
export function resolveGizmoReply(raw: unknown, books: GizmoBook[]): GizmoReply {
  const answer = gizmoAnswer.parse(raw);
  const ids = [...new Set(answer.bookIds)];
  if (ids.some(id => !books.some(book => book.id === id))) throw new Error("Referencia ajena al catálogo");
  return { text: answer.text, suggestions: answer.suggestions, books: ids.map(id => books.find(book => book.id === id) as GizmoBook) };
}
