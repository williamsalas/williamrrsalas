/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // The fishing game is its own page and doesn't load the React app
      input: ["index.html", "fish/index.html"],
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    // Node 25 ships its own localStorage, which hides the one from jsdom.
    execArgv: ["--no-experimental-webstorage"],
  },
});
