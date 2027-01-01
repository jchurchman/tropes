// What the site shows, for the browser (main.ts) and for the build, which draws every page ahead of time.
import { defineListDetail } from "../src/list-detail";
import { renderMarkdown } from "./markdown";
import { buildPages, siteShell, type Page } from "./pages";

/** `files` maps repo-relative paths to their markdown; `base` is the path the site lives at, with slashes around it. */
export function buildSite(files: Record<string, string>, base: string) {
  const pages = buildPages(files);
  const href = (slug: string | null) => (slug ? `${base}${slug}/` : base);
  const hrefsByPath = new Map(pages.map((page) => [page.path, href(page.slug)]));

  const list = defineListDetail<Page, "body">({
    name: { singular: "page" },
    description: "Pages of the tropes documentation: one per trope, guides, and the API reference.",
    items: pages,
    id: "slug",
    fields: [
      { key: "slug" },
      { key: "title" },
      { key: "section" },
      { key: "summary" },
      { key: "order", type: "number" },
      {
        key: "body",
        type: "longtext",
        value: (page) => page.markdown,
        description: "The page's markdown.",
        render: (_, page) => {
          const template = document.createElement("template");
          template.innerHTML = renderMarkdown(page.markdown, page.path, hrefsByPath);
          return template.content;
        },
      },
    ],
    search: ["title", "summary", "body"],
    filters: ["section"],
    list: { title: "title", subtitle: "summary", meta: ["section"], sort: { key: "order" } },
    detail: { body: "body", fields: [] },
    itemHref: href,
    labels: { search: "Search the docs", back: "All pages" },
  });

  return {
    pages,
    href,
    list,
    shell: siteShell(pages, href),
    title: (page: Page | undefined) => (page ? `${page.title} · tropes docs` : "tropes docs"),
  };
}
