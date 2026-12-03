"use client";

import { useEffect, useRef } from "react";

/** Reports geometry only, after a verified handshake with the embedding page. */
export function useEmbedSize(enabled: boolean) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!enabled || !root || window.parent === window) return;
    let parentOrigin: string | null = null;
    let frame = 0;
    let force = false;
    let stopped = false;
    let previous = "";
    const watched = new Set<Element>();

    const measure = () => {
      frame = 0;
      if (stopped || !parentOrigin) return;
      const panel = root.querySelector<HTMLElement>("[data-embed-table]");
      const grid = panel?.querySelector<HTMLElement>("[data-embed-grid]");
      const viewport = panel?.querySelector<HTMLElement>(
        "[data-embed-viewport]",
      );
      const rootBox = root.getBoundingClientRect();
      const padding = getComputedStyle(root);
      const insetX =
        parseFloat(padding.paddingLeft) + parseFloat(padding.paddingRight);
      const insetBottom = parseFloat(padding.paddingBottom);
      let width: number;
      let height: number;
      if (panel && grid && viewport) {
        const gridBox = grid.getBoundingClientRect();
        const borderX = panel.offsetWidth - panel.clientWidth;
        const verticalScrollbar = viewport.offsetWidth - viewport.clientWidth;
        width = gridBox.width + borderX + verticalScrollbar + insetX;
        // Measure the unclipped grid, never the iframe's own viewport height.
        height =
          panel.getBoundingClientRect().top -
          rootBox.top +
          root.scrollTop +
          gridBox.height +
          panel.offsetHeight -
          viewport.clientHeight +
          insetBottom;
      } else {
        const state = root.querySelector<HTMLElement>("[data-embed-state]");
        if (!state) return;
        width = 560;
        height =
          state.getBoundingClientRect().bottom -
          rootBox.top +
          root.scrollTop +
          insetBottom;
      }
      const size = {
        width: Math.max(1, Math.ceil(width)),
        height: Math.max(1, Math.ceil(height)),
      };
      const signature = `${size.width}:${size.height}`;
      if (force || previous !== signature) {
        previous = signature;
        window.parent.postMessage(
          { type: "sheet2web:embed:size", version: 1, ...size },
          parentOrigin,
        );
      }
      force = false;
    };
    const schedule = () => {
      if (!stopped && !frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    const watch = () => {
      const targets = new Set<Element>([
        root,
        ...root.querySelectorAll(
          "[data-embed-table], [data-embed-grid], [data-embed-state], [data-embed-viewport], header",
        ),
      ]);
      for (const element of watched)
        if (!targets.has(element)) {
          observer.unobserve(element);
          watched.delete(element);
        }
      for (const element of targets)
        if (!watched.has(element)) {
          observer.observe(element);
          watched.add(element);
        }
      schedule();
    };
    const message = (event: MessageEvent) => {
      if (
        event.source !== window.parent ||
        event.data?.type !== "sheet2web:embed:init" ||
        event.data.version !== 1
      )
        return;
      try {
        if (!["http:", "https:"].includes(new URL(event.origin).protocol))
          return;
      } catch {
        return;
      }
      parentOrigin = event.origin;
      force = true;
      schedule();
    };
    const changes = new MutationObserver(watch);
    changes.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["style", "class", "data-theme"],
    });
    window.addEventListener("message", message);
    watch();
    void document.fonts.ready.then(schedule);
    // This readiness signal contains no dimensions, data or credentials.
    window.parent.postMessage(
      { type: "sheet2web:embed:ready", version: 1 },
      "*",
    );
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      changes.disconnect();
      window.removeEventListener("message", message);
    };
  }, [enabled]);

  return ref;
}
