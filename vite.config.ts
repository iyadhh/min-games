import { resolve } from "node:path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      input: {
        hub: resolve(__dirname, "index.html"),
        "fruit-merge": resolve(__dirname, "fruit-merge/index.html"),
        snake: resolve(__dirname, "snake/index.html"),
        shark: resolve(__dirname, "shark/index.html"),
        rocket: resolve(__dirname, "rocket/index.html"),
        dash: resolve(__dirname, "dash/index.html"),
      },
    },
  },
  plugins: [
    VitePWA({
      // Each page has its own hand-written manifest and registers the worker itself.
      manifest: false,
      injectRegister: false,
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,webmanifest}"],
        navigateFallback: null,
        // A new version takes over as soon as it is downloaded (no waiting for every tab to close).
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
