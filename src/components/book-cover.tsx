import { bookEdition } from "@/lib/book-editions";
import { useState, type CSSProperties } from "react";

type BookCoverProps = {
  isbn?: string;
  title: string;
  author: string;
  genre: string;
  size?: "small" | "large";
  decorative?: boolean;
};

// Stable across server/client renders and sorting; no remote image dependencies.
function coverSeed(text: string) {
  return Array.from(text).reduce((hash, character) => (Math.imul(hash, 31) + (character.codePointAt(0) ?? 0)) >>> 0, 7);
}

function CoverArtwork({ motif }: { motif: number }) {
  return <svg className="book-cover-art" viewBox="0 0 200 240" fill="none" aria-hidden="true" focusable="false">
    {motif === 0 && <>
      <circle cx="115" cy="80" r="47" fill="currentColor" opacity=".8" />
      <circle cx="135" cy="62" r="40" className="book-cover-cutout" />
      <path d="M22 170 76 90 132 170M88 180 147 114 192 180" stroke="currentColor" strokeWidth="1.5" />
      <path d="m40 45 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor" />
    </>}
    {motif === 1 && <>
      <circle cx="102" cy="90" r="40" fill="currentColor" opacity=".65" />
      <ellipse cx="102" cy="90" rx="86" ry="25" transform="rotate(-35 102 90)" stroke="currentColor" strokeWidth="2" />
      <ellipse cx="102" cy="90" rx="67" ry="18" transform="rotate(-35 102 90)" stroke="currentColor" />
      <path d="M40 25h5m-2.5-2.5v5M166 135h8m-4-4v8M155 30h5m-2.5-2.5v5" stroke="currentColor" strokeWidth="2" />
    </>}
    {motif === 2 && <>
      {[0, 1, 2, 3].map(i => <path key={i} d={`M${30 + i * 13} 180V88a${70 - i * 13} ${70 - i * 13} 0 0 1 ${140 - i * 26} 0v92`} stroke="currentColor" strokeWidth={i === 0 ? 2 : 1} opacity={1 - i * .15} />)}
      <circle cx="100" cy="100" r="14" fill="currentColor" />
      <path d="m97 110-7 32h20l-7-32" fill="currentColor" />
    </>}
    {motif === 3 && <>
      <path d="M98 180C100 125 86 83 126 36M98 137C68 136 48 113 53 89c30 2 44 21 45 48ZM100 110c35-4 52-24 47-49-31 6-45 21-47 49ZM101 161c31-1 48-15 51-36-28-3-47 10-51 36Z" stroke="currentColor" strokeWidth="2" />
      <circle cx="61" cy="45" r="16" fill="currentColor" opacity=".5" />
    </>}
    {motif === 4 && <>
      <circle cx="100" cy="78" r="42" stroke="currentColor" strokeWidth="2" />
      <circle cx="100" cy="78" r="32" fill="currentColor" opacity=".6" />
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M15 ${130 + i * 13}Q58 ${104 + i * 13} 100 ${130 + i * 13}T185 ${130 + i * 13}`} stroke="currentColor" strokeWidth="2" opacity={1 - i * .12} />)}
    </>}
    {motif === 5 && <>
      <path d="m100 25 65 65-65 65-65-65Z" stroke="currentColor" strokeWidth="2" />
      <path d="m100 45 45 45-45 45-45-45Z" fill="currentColor" opacity=".4" />
      <path d="M20 175 100 95l80 80M20 190l80-80 80 80" stroke="currentColor" />
      <circle cx="100" cy="90" r="9" fill="currentColor" />
    </>}
    <path d="M20 215h160" stroke="currentColor" opacity=".35" />
  </svg>;
}

export function BookCover({ isbn, title, author, genre, size = "large", decorative = false }: BookCoverProps) {
  const [failedSource, setFailedSource] = useState<string>();
  const edition = bookEdition(isbn);
  if (edition && failedSource !== edition.cover) return <img
    src={edition.cover} className={`book-cover-photo book-cover-photo-${size}`}
    width={200} height={300} loading={size === "small" ? "lazy" : "eager"} decoding="async"
    alt={decorative ? "" : `Portada de ${title}, de ${author}`} aria-hidden={decorative || undefined}
    onError={() => setFailedSource(edition.cover)} />;
  return <IllustratedCover title={title} author={author} genre={genre} size={size} decorative={decorative} />;
}

function IllustratedCover({ title, author, genre, size = "large", decorative = false }: BookCoverProps) {
  const seed = coverSeed(`${title}|${author}`);
  const normalized = genre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const motifs: Record<string, number> = { fantasia: 0, "ciencia ficcion": 1, misterio: 2, romance: 3, poesia: 4, historia: 5 };
  const motif = motifs[normalized] ?? seed % 6;
  const style = { "--cover-angle": `${130 + seed % 65}deg` } as CSSProperties;
  return (
    <div className={`book-cover book-cover-${size}`} data-cover-tone={seed % 8} data-cover-motif={motif} style={style}
      role={decorative ? undefined : "img"} aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : `Portada de diseño de ${title}, de ${author}`}>
      <CoverArtwork motif={motif} />
      <span className="book-cover-genre">{genre}</span>
      <div className="book-cover-lettering">
        <strong className="book-cover-title">{title}</strong>
        <span className="book-cover-author">{author}</span>
      </div>
      <span className="book-cover-imprint" aria-hidden="true">GREMLIB · LECTURAS</span>
    </div>
  );
}
