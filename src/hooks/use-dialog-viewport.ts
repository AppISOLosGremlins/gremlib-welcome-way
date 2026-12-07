import { useEffect, useState, type CSSProperties } from "react";

/** Keep portalled dialogs inside the visible area when a mobile keyboard opens.
 * Ignore pinch zoom: the user must remain free to magnify and pan the interface.
 */
export function useDialogViewport(open: boolean) {
  const [style, setStyle] = useState<CSSProperties>({});
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) { setStyle({}); return; }
    const update = () => setStyle(viewport.scale === 1 ? {
      "--dialog-height": `${viewport.height}px`,
      "--dialog-top": `${viewport.offsetTop}px`,
    } as CSSProperties : {});
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [open]);
  return style;
}
