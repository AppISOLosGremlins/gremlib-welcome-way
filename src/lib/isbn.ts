/** Canonical ISBN-13, including conversion from a checksum-valid ISBN-10. */
export function normalizeIsbn(value: string): string | null {
  const code = value.trim().replace(/^ISBN(?:-1[03])?\s*:?\s*/i, "").replace(/[\s-]/g, "").toUpperCase();
  if (/^\d{9}[\dX]$/.test(code)) {
    const sum = Array.from(code).reduce((total, c, i) => total + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
    if (sum % 11 !== 0) return null;
    const base = `978${code.slice(0, 9)}`;
    const digit = (10 - Array.from(base).reduce((total, c, i) => total + Number(c) * (i % 2 ? 3 : 1), 0) % 10) % 10;
    return base + digit;
  }
  if (!/^97[89]\d{10}$/.test(code)) return null;
  return Array.from(code).reduce((total, c, i) => total + Number(c) * (i % 2 ? 3 : 1), 0) % 10 === 0 ? code : null;
}
export function matchBookIsbn<T extends { isbn: string }>(books: T[], input: string): T[] {
  const isbn = normalizeIsbn(input);
  return isbn ? books.filter(book => normalizeIsbn(book.isbn) === isbn) : [];
}
