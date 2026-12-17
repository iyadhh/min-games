/** Registers the site-wide service worker (offline play). `root` is the path to the site root, e.g. "../". */
export function registerServiceWorker(root: string): void {
  if (!("serviceWorker" in navigator) || import.meta.env.DEV) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(new URL(`${root}sw.js`, location.href)).catch(() => {});
  });
}
