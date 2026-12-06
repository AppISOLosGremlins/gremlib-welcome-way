import { normalizeIsbn } from "./isbn";

// Edition metadata, not a second catalog: only books present in the database appear.
export const featuredEditions: Record<string, { cover: string; publisher: string; priority: number }> = {
  "9788408268130": { cover: "/covers/9788408268130.webp", publisher: "Booket", priority: 1 },
  "9788466373005": { cover: "/covers/9788466373005.jpg", publisher: "Debolsillo", priority: 2 },
};
export function bookEdition(isbn = "") {
  return featuredEditions[normalizeIsbn(isbn) ?? ""];
}
export function prioritizeFeaturedBooks<T extends { isbn: string }>(books: T[]): T[] {
  return [...books].sort((a, b) => (bookEdition(a.isbn)?.priority ?? 999) - (bookEdition(b.isbn)?.priority ?? 999));
}
