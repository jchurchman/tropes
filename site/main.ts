import {
  defineListDetail,
  defineListDetailElement,
  type TropeListDetailElement,
} from "../src/list-detail";
import { defineShell, defineShellElement, type TropeShellElement } from "../src/shell";
import { renderMarkdown } from "./markdown";
import { buildPages, siteShell, type Page } from "./pages";

const raw = import.meta.glob(["../README.md", "../docs/**/*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const files = Object.fromEntries(Object.entries(raw).map(([key, md]) => [key.replace(/^\.\.\//, ""), md]));
const pages = buildPages(files);
const slugsByPath = new Map(pages.map((p) => [p.path, p.slug]));

const pageParam = (href: string) => new URL(href, location.href).searchParams.get("page");
const href = (slug: string | null) => (slug ? `?page=${slug}` : location.pathname);

const docs = defineListDetail<Page>({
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
        template.innerHTML = renderMarkdown(page.markdown, page.path, slugsByPath);
        return template.content;
      },
    },
  ],
  search: ["title", "summary", "body"],
  filters: ["section"],
  list: { title: "title", subtitle: "summary", meta: ["section"], sort: { key: "order" } },
  detail: { body: "body", fields: [] },
  param: "page",
  labels: { search: "Search the docs", back: "All pages" },
});

defineShellElement();
defineListDetailElement();

const shell = document.querySelector<TropeShellElement>("trope-shell")!;
shell.config = defineShell({
  ...siteShell(pages, href),
  isCurrent: (link) => pageParam(link) === pageParam(location.href),
});
const list = document.querySelector<TropeListDetailElement>("trope-list-detail")!;
list.config = docs;

function scrollToAnchor() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) document.getElementById(id)?.scrollIntoView();
}

// After every page change: mark it in the nav, retitle the tab, and honor a #section anchor
// once the page has drawn.
function onPageChange() {
  shell.refresh();
  const page = pages.find((p) => p.slug === pageParam(location.href));
  document.title = page ? `${page.title} · tropes docs` : "tropes docs";
  requestAnimationFrame(scrollToAnchor);
}
list.addEventListener("trope-list-detail:select", onPageChange);
onPageChange();

// Links between docs (?page=...) stay in the page: push the URL and let list-detail follow it,
// as it does for back/forward.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest("a");
  if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
  const url = new URL(link.href);
  if (!url.searchParams.has("page") && url.search) return;
  event.preventDefault();
  if (url.href !== location.href) history.pushState(null, "", url);
  dispatchEvent(new PopStateEvent("popstate"));
  onPageChange();
});
