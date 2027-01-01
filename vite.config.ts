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
        "table/index": "../src/table/index.ts",
        "shell/index": "../src/shell/index.ts",
        "board/index": "../src/board/index.ts",
        "command/index": "../src/command/index.ts",
        "consent/index": "../src/consent/index.ts",
        "detail/index": "../src/detail/index.ts",
        "form/index": "../src/form/index.ts",
        "query/index": "../src/query/index.ts",
        "wizard/index": "../src/wizard/index.ts",
        "server/index": "../src/server/index.ts",
        "react/index": "../src/react/index.ts",
        "react/browser": "../src/react/browser.ts",
      },
      formats: ["es"],
    },
    rolldownOptions: { external: ["react"] },
  },
  test: {
    root: ".",
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}", "site/**/*.test.ts"],
  },
});
