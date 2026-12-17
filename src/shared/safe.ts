export interface Insets { top: number; right: number; bottom: number; left: number; }

let cached: Insets | null = null;

/** The phone's safe area (notch, status bar, home bar, rounded corners) in CSS pixels. */
export function safeInsets(): Insets {
  if (cached) return cached;
  if (typeof document === "undefined") return { top: 0, right: 0, bottom: 0, left: 0 };
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;" +
    "padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)";
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  cached = { top: parseFloat(cs.paddingTop) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0, left: parseFloat(cs.paddingLeft) || 0 };
  probe.remove();
  return cached;
}

if (typeof window !== "undefined") window.addEventListener("resize", () => { cached = null; });
