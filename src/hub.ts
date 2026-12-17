import { lockOrientation } from "./shared/orientation";
import { registerServiceWorker } from "./shared/pwa";

for (const el of document.querySelectorAll<HTMLElement>("[data-best]")) {
  let best: string | null = null;
  try { best = localStorage.getItem(el.dataset.best ?? ""); } catch { /* storage blocked */ }
  el.textContent = best ? `Best: ${best}` : "";
}
registerServiceWorker("./");
lockOrientation("portrait");
