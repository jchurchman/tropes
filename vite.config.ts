/// <reference types="vitest/config" />
import { defineConfig } from "vite";

export default defineConfig({
  root: "examples",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    lib: {
      entry: {
        "auth/index": "../src/auth/index.ts",
        "list-detail/index": "../src/list-detail/index.ts",
        "dialog/index": "../src/dialog/index.ts",
      },
      formats: ["es"],
    },
  },
  test: {
    root: ".",
    environment: "happy-dom",
    include: ["src/**/*.test.ts"],
  },
});
