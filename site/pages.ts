// Turns the repo's markdown files into the docs site's pages. No DOM and no Vite here, so the
// build (vite.site.config.ts) can reuse it to write llms.txt.
import type { NavGroup, ShellConfig } from "../src/shell";

export type Section = "Start" | "Tropes" | "Guides" | "Reference";

export interface Page {
  slug: string;
  /** Repo-relative path, e.g. docs/auth.md. */
  path: string;
  section: Section;
  title: string;
  summary: string;
  markdown: string;
  order: number;
}

const tropes = ["auth", "form", "wizard", "list-detail", "detail", "table", "board", "shell", "command", "consent"];
const guides = ["data", "navigation", "server", "query", "renderers", "decisions", "prior-art", "refine"];
const sections: Section[] = ["Start", "Tropes", "Guides", "Reference"];

export function slugForPath(path: string): string {
  if (path === "README.md") return "overview";
  return path
    .replace(/^docs\//, "")
    .replace(/(^|\/)index\.md$/, "")
    .replace(/\.md$/, "")
    .replace(/\//g, "-")
    .replace(/^$/, "reference");
}

function sectionFor(path: string, slug: string): Section {
  if (path === "README.md") return "Start";
  if (path.startsWith("docs/reference/")) return "Reference";
  return tropes.includes(slug) ? "Tropes" : "Guides";
}

/** First sentence of the first prose paragraph after the H1: the page's one-line summary. */
function summaryOf(markdown: string): string {
  const afterTitle = markdown.slice(markdown.search(/^# /m)).split("\n").slice(1).join("\n");
  const paragraph = afterTitle
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => /^[A-Za-z]/.test(p));
  const text = (paragraph ?? "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*]/g, "");
  return text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
}

/** `files` maps repo-relative paths (README.md, docs/...) to their markdown. */
export function buildPages(files: Record<string, string>): Page[] {
  const pages = Object.entries(files).map(([path, markdown]) => {
    const slug = slugForPath(path);
    const section = sectionFor(path, slug);
    const h1 = markdown.match(/^# (.+)$/m)?.[1] ?? slug;
    // docs/reference/<module>/... pages belong to that module's reference.
    const module = path.split("/")[2]?.replace(/\.md$/, "") ?? h1;
    const nested = path.split("/").length > 4;
    const title =
      slug === "overview" ? "Overview"
      : slug === "reference" ? "API reference"
      : section === "Reference" ? `${h1} reference`
      : h1;
    const within =
      section === "Tropes" ? tropes.indexOf(slug)
      : section === "Guides" ? guides.indexOf(slug)
      : slug === "reference" ? -1
      : 0;
    return {
      slug,
      path,
      section,
      title,
      summary:
        section === "Reference"
          ? slug === "reference"
            ? "Every exported type and option, generated from the source."
            : nested
              ? `Part of the tropes/${module} reference.`
              : `Every exported type and option in tropes/${module}.`
          : summaryOf(markdown),
      markdown,
      order: sections.indexOf(section) * 100 + (within < 0 ? 0 : within + 1),
    };
  });
  return pages.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

/**
 * Where a link in one page's markdown should point once published: links to other docs go
 * through `to`, with what `byPath` has for them; anything else is left alone.
 */
export function rewriteHref(
  href: string,
  fromPath: string,
  byPath: Map<string, string>,
  to: (found: string, hash: string) => string,
): string {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#")) return href;
  const url = new URL(href, `https://repo.invalid/${fromPath}`);
  const found = byPath.get(url.pathname.slice(1));
  return found ? to(found, url.hash) : href;
}

/** On the site, other docs are links to their pages (keeping their #anchor). */
export const siteHref = (href: string, fromPath: string, hrefsByPath: Map<string, string>) =>
  rewriteHref(href, fromPath, hrefsByPath, (page, hash) => page + hash);

/** The page's markdown with links to other docs pointing at their copies under md/. */
export function markdownCopy(page: Page, slugsByPath: Map<string, string>): string {
  return page.markdown.replace(/\]\(([^)\s]+)\)/g, (_, href: string) =>
    `](${rewriteHref(href, page.path, slugsByPath, (slug, hash) => `${slug}.md${hash}`)})`,
  );
}

/** Shell navigation for the site. `href` turns a slug (or null, the list of all pages) into a URL. */
export function siteShell(pages: Page[], href: (slug: string | null) => string): ShellConfig {
  const link = (p: Page) => ({ label: p.title.replace(/ reference$/, ""), href: href(p.slug), description: p.summary || undefined });
  const group = (section: Section): NavGroup => ({
    label: section,
    links: pages.filter((p) => p.section === section).map(link),
  });
  return {
    brand: { label: "tropes docs", href: href(null) },
    description: "Docs for tropes: config-driven UI flows as Web Components, for people and agents.",
    nav: [
      { label: "Overview", href: href("overview") },
      { label: "All pages", href: href(null) },
      { label: "Renderers", href: href("renderers") },
      { label: "Reference", href: href("reference") },
      { label: "GitHub", href: "https://github.com/jchurchman/tropes" },
    ],
    sidebar: sections.filter((s) => s !== "Start").map(group),
    footer: { groups: sections.map(group), note: "Built with tropes: the shell and list-detail tropes render this site." },
  };
}
