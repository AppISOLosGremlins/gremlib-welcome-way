import { describe, expect, it } from "vitest";
import { BinaryBitmap, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } from "@zxing/library";
import { matchBookIsbn, normalizeIsbn } from "./isbn";
import { prioritizeFeaturedBooks } from "./book-editions";

describe("ISBN and EAN camera decoder", () => {
  it.each(["9788408268130", "9788466373005"])("decodes an actual EAN-13 pixel image for %s", isbn => {
    // Independent EAN-13 fixture encoder, rendered to luminance pixels.
    const left = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
    const parity = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"][Number(isbn[0])] ?? "";
    const invert = (bits: string) => bits.replace(/[01]/g, bit => bit === "0" ? "1" : "0");
    let bars = "00000000000101";
    for (let i = 1; i <= 6; i++) {
      const bits = left[Number(isbn[i])] ?? "";
      bars += parity[i - 1] === "L" ? bits : invert(bits).split("").reverse().join("");
    }
    bars += "01010";
    for (let i = 7; i <= 12; i++) bars += invert(left[Number(isbn[i])] ?? "");
    bars += "10100000000000";
    const width = bars.length * 3, height = 160;
    const pixels = new Uint8ClampedArray(width * height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels[y * width + x] = y > 10 && y < 150 && bars[Math.floor(x / 3)] === "1" ? 0 : 255;
    const bitmap = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels, width, height)));
    expect(new MultiFormatReader().decodeWithState(bitmap).getText()).toBe(isbn);
  });
  it("normalizes valid ISBN-10/13 and rejects wrong checksums, non-books and URLs", () => {
    expect(normalizeIsbn("ISBN: 978-84-0826813-0")).toBe("9788408268130");
    expect(normalizeIsbn("0-306-40615-2")).toBe("9780306406157");
    for (const input of ["9788408268131", "4006381333931", "https://evil.test/9788408268130", "123", ""]) expect(normalizeIsbn(input)).toBeNull();
  });
  it("matches the exact edition, including hyphenated values, without substring matches", () => {
    const books = [{ isbn: "978-84-663-7300-5" }, { isbn: "9788408268130" }];
    expect(matchBookIsbn(books, "9788466373005")).toEqual([books[0]]);
    expect(matchBookIsbn(books, "9780306406157")).toEqual([]);
  });
  it("pins the two editions without changing input or the order of other books", () => {
    const books = [{ isbn: "other" }, { isbn: "9788466373005" }, { isbn: "9788408268130" }, { isbn: "last" }];
    expect(prioritizeFeaturedBooks(books)).toEqual([books[2], books[1], books[0], books[3]]);
    expect(books[0]?.isbn).toBe("other");
  });
});
