// The last step of `npm run build`, after vite (JavaScript) and tsc (types).
import { copyFileSync, globSync, readFileSync, writeFileSync } from "node:fs";

// TypeScript projects using Node's module rules only follow relative imports that have an extension.
// Without this, every tropes type silently becomes `any` for them.
for (const file of globSync("dist/**/*.d.ts")) {
  const source = readFileSync(file, "utf8");
  writeFileSync(file, source.replace(/(from |import\()"(\.[^"]*?)(?:\.js)?"/g, '$1"$2.js"'));
}

copyFileSync("src/shell/current.css", "dist/shell/current.css");
