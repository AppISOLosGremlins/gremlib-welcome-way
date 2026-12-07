import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useDialogViewport } from "./use-dialog-viewport";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("updates the visible area for a keyboard, respects pinch zoom, and releases listeners", () => {
  const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
  const remove = vi.spyOn(viewport, "removeEventListener");
  vi.stubGlobal("visualViewport", viewport);
  const { result, unmount } = renderHook(() => useDialogViewport(true));
  expect(result.current).toEqual({ "--dialog-height": "800px", "--dialog-top": "0px" });
  act(() => { viewport.height = 360; viewport.offsetTop = 40; viewport.dispatchEvent(new Event("resize")); });
  expect(result.current).toEqual({ "--dialog-height": "360px", "--dialog-top": "40px" });
  act(() => { viewport.scale = 2; viewport.dispatchEvent(new Event("resize")); });
  expect(result.current).toEqual({});
  unmount();
  expect(remove.mock.calls.map(call => call[0])).toEqual(["resize", "scroll"]);
});

it("uses CSS fallbacks when VisualViewport is not available", () => {
  vi.stubGlobal("visualViewport", undefined);
  const { result } = renderHook(() => useDialogViewport(true));
  expect(result.current).toEqual({});
});
