import { afterEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), fetch: vi.fn() }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (handler: unknown) => handler };
  return builder;
} }));
import { askGizmo } from "./gizmo.functions";
import type { GizmoResult } from "./gizmo";
const invoke = askGizmo as unknown as (input: unknown) => Promise<GizmoResult>;
const call = () => invoke({ context: { userId: "user", supabase: { rpc: mocks.rpc, from: mocks.from } }, data: { messages: [{ role: "user", text: "Recomiéndame algo" }] } });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe("Gizmo server boundary", () => {
  it("does not contact Gemini without a configured key", async () => {
    vi.stubEnv("GEMINI_API_KEY", ""); vi.stubGlobal("fetch", mocks.fetch);
    expect((await call()).ok).toBe(false); expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("fails closed when the quota migration is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubGlobal("fetch", mocks.fetch);
    mocks.rpc.mockResolvedValue({ data: null, error: { code: "missing" } });
    expect((await call()).ok).toBe(false); expect(mocks.from).not.toHaveBeenCalled(); expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("does not spend provider quota after reaching the user limit", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubGlobal("fetch", mocks.fetch);
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    expect((await call()).ok).toBe(false); expect(mocks.fetch).not.toHaveBeenCalled();
  });
  it("sends no external tools, uses the fixed model and handles provider quota", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test"); vi.stubGlobal("fetch", mocks.fetch);
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.from.mockImplementation(() => ({ select: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }), range: async () => ({ data: [], error: null }) }) }) }));
    mocks.fetch.mockResolvedValue({ ok: false, status: 429 });
    const result = await call();
    expect(result.ok).toBe(false);
    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    expect(mocks.fetch.mock.calls[0]?.[0]).toContain("gemini-3.5-flash-lite:generateContent");
    const body = JSON.parse(mocks.fetch.mock.calls[0]?.[1].body);
    expect(body.tools).toBeUndefined();
    expect(body.systemInstruction.parts[0].text).toContain("CATÁLOGO_ACTUAL");
  });
});
