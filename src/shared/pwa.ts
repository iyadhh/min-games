/**
 * Registers the site-wide service worker (offline play) and keeps the installed app up to date:
 * it checks for a new version on start and whenever the app comes back to the screen, and reloads
 * once when a new version takes over. `root` is the path to the site root, e.g. "../".
 */
export function registerServiceWorker(root: string): void {
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  const sw = navigator.serviceWorker;
  const hadController = !!sw.controller;
  let reloaded = false;
  sw.addEventListener("controllerchange", () => {
    // Only reload for an update, not the very first install.
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  window.addEventListener("load", () => {
    sw.register(new URL(`${root}sw.js`, location.href)).then((reg) => {
      // An older build may be waiting for permission to take over: give it.
      reg.waiting?.postMessage({ type: "SKIP_WAITING" });
      const check = () => { reg.update().catch(() => {}); };
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
      check();
    }).catch(() => {});
  });
}
