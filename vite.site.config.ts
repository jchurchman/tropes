// Builds the docs site (site/) into dist-site/. Separate from vite.config.ts, which builds the
// library. Besides the page, the build writes llms.txt and a plain-markdown copy of every doc
// under md/, so agents can read the docs without running the site.
import { globSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { llmsTxt } from "./src/shell/agent";
import { buildPages, markdownCopy, siteShell } from "./site/pages";

function agentFiles(): Plugin {
  return {
    name: "tropes-docs-agent-files",
    apply: "build",
    generateBundle() {
      const paths = ["README.md", ...globSync("docs/**/*.md")];
      const pages = buildPages(Object.fromEntries(paths.map((p) => [p, readFileSync(p, "utf8")])));
      const slugsByPath = new Map(pages.map((p) => [p.path, p.slug]));
      for (const page of pages) {
        this.emitFile({ type: "asset", fileName: `md/${page.slug}.md`, source: markdownCopy(page, slugsByPath) });
      }
      // In llms.txt every link points at the markdown copy: that's what an agent wants to read.
      const base = process.env.SITE_URL ?? "http://localhost:4173/";
      const nav = siteShell(pages, (slug) => `md/${slug ?? "overview"}.md`);
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt(nav, base) });
    },
  };
}

export default defineConfig({
  root: "site",
  base: "./",
  plugins: [agentFiles()],
  build: { outDir: "../dist-site", emptyOutDir: true },
});
