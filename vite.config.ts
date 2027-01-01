/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // The homepage is the fishing game, which doesn't load the React app.
      // The React app has a page for each of its routes, because GitHub Pages
      // only knows files.
      // Tiny Atlas is another page of its own, and the only one with Three.js.
      input: [
        "index.html",
        "about.html",
        "btc.html",
        "atlas.html",
        "fish/index.html",
      ],
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    // Node 25 ships its own localStorage, which hides the one from jsdom.
    execArgv: ["--no-experimental-webstorage"],
  },
});
