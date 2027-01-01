// Builds the docs site (site/) into dist-site/. Separate from vite.config.ts, which builds the
// library. Each doc becomes its own HTML page, drawn ahead of time, so it reads without JavaScript. The
// build also writes llms.txt and a plain-markdown copy of every doc under md/, for agents.
import { globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { llmsTxt } from "./src/shell/agent";
import { renderTrope } from "./src/server";
import { buildSite } from "./site/docs";
import { markdownCopy, siteShell, type Page } from "./site/pages";

const url = process.env.SITE_URL ?? "http://localhost:4173/";
const base = new URL(url).pathname.replace(/\/?$/, "/");

const readDocs = () => Object.fromEntries(["README.md", ...globSync("docs/**/*.md")].map((path) => [path, readFileSync(path, "utf8")]));

function agentFiles(): Plugin {
  return {
    name: "tropes-docs-agent-files",
    apply: "build",
    generateBundle() {
      const { pages } = buildSite(readDocs(), base);
      const slugsByPath = new Map(pages.map((p) => [p.path, p.slug]));
      for (const page of pages) {
        this.emitFile({ type: "asset", fileName: `md/${page.slug}.md`, source: markdownCopy(page, slugsByPath) });
      }
      // In llms.txt every link points at the markdown copy: that's what an agent wants to read.
      const nav = siteShell(pages, (slug) => `md/${slug ?? "overview"}.md`);
      this.emitFile({ type: "asset", fileName: "llms.txt", source: llmsTxt(nav, url) });
    },
  };
}

/** Write <slug>/index.html for every doc, from the built index.html, and fill in index.html itself. */
function staticPages(): Plugin {
  const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  return {
    name: "tropes-docs-static-pages",
    apply: "build",
    writeBundle({ dir }) {
      const template = readFileSync(`${dir}/index.html`, "utf8");
      const site = buildSite(readDocs(), base);

      function write(page?: Page) {
        const { shell, list } = site;
        const children = renderTrope("trope-list-detail", { config: list, openId: page?.slug ?? null }, { locale: "en" });
        const body = renderTrope("trope-shell", { config: shell, current: site.href(page?.slug ?? null), children }, { locale: "en" });
        const replace = (html: string, pattern: RegExp, to: string) => {
          if (!pattern.test(html)) throw new Error(`site/index.html has nothing like ${pattern}`);
          return html.replace(pattern, () => to);
        };
        let html = replace(template, /<title>.*?<\/title>/, `<title>${escape(site.title(page))}</title>`);
        html = replace(html, /\s*<!-- The build.*?-->/s, "");
        html = replace(html, /<trope-shell>.*<\/trope-shell>/s, body);
        if (page) {
          html = replace(html, /<meta name="description".*?>/, `<meta name="description" content="${escape(page.summary)}" />`);
          html = replace(html, /(?=<\/head>)/, `  <link rel="alternate" type="text/markdown" href="${base}md/${page.slug}.md" />\n  `);
        }
        const folder = page ? `${dir}/${page.slug}` : dir!;
        mkdirSync(folder, { recursive: true });
        writeFileSync(`${folder}/index.html`, html);
      }
      write();
      for (const page of site.pages) write(page);
    },
  };
}

export default defineConfig({
  root: "site",
  base,
  plugins: [agentFiles(), staticPages()],
  build: { outDir: "../dist-site", emptyOutDir: true },
});
