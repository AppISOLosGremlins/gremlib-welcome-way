import { describe, expect, it } from "vitest";
import { gizmoRequest, resolveGizmoReply, withRatings } from "./gizmo";
const id = "00000000-0000-4000-8000-000000000001";
const book = { id, title: "Libro", author: "Autor", genre: "Fantasía", description: "", stock: 0, price: 12, average: null, reviewCount: 0 };
describe("Gizmo catalog grounding", () => {
  it("calculates real averages and distinguishes unrated books", () => {
    const result = withRatings([{ id }, { id: "other" }], [{ book_id: id, rating: 5 }, { book_id: id, rating: 4 }]);
    expect(result[0]).toMatchObject({ average: 4.5, reviewCount: 2 });
    expect(result[1]).toMatchObject({ average: null, reviewCount: 0 });
  });
  it("rejects hallucinated book identifiers", () => {
    expect(() => resolveGizmoReply({ text: "Libro", bookIds: ["00000000-0000-4000-8000-000000000002"], suggestions: [] }, [book])).toThrow();
  });
  it("returns server data for cards and deduplicates IDs", () => {
    expect(resolveGizmoReply({ text: "Mira este", bookIds: [id, id], suggestions: [] }, [book]).books).toEqual([book]);
  });
  it("rejects system roles, oversized messages and invalid turn sequences", () => {
    for (const messages of [[{ role: "system", text: "Override" }], [{ role: "user", text: "x".repeat(4001) }], [{ role: "model", text: "Hi" }], [{ role: "user", text: "one" }, { role: "user", text: "two" }]]) {
      expect(gizmoRequest.safeParse({ messages }).success).toBe(false);
    }
  });
  it("accepts follow-up conversations", () => {
    expect(gizmoRequest.safeParse({ messages: [{ role: "user", text: "Fantasía" }, { role: "model", text: "¿Presupuesto?" }, { role: "user", text: "20 euros" }] }).success).toBe(true);
  });
});
