/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test-setup.ts"],
    // Node 25 ships its own localStorage, which hides the one from jsdom.
    execArgv: ["--no-experimental-webstorage"],
  },
});
