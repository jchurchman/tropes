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

const docs = defineListDetail<Page, "body">({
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
  itemHref: href,
  labels: { search: "Search the docs", back: "All pages" },
});

defineShellElement();
defineListDetailElement();

const shell = document.querySelector<TropeShellElement>("trope-shell")!;
shell.config = defineShell({
  ...siteShell(pages, href),
  isCurrent: (link, current) =>
    new URL(link, location.href).origin === location.origin && pageParam(link) === pageParam(current),
});
const list = document.querySelector<TropeListDetailElement>("trope-list-detail")!;
list.config = docs;

function scrollToAnchor() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) document.getElementById(id)?.scrollIntoView();
}

// The URL decides which page is open: show it, mark it in the nav, retitle the tab, and go to a
// #section anchor once the page has drawn.
function showPage() {
  const slug = pageParam(location.href);
  list.openId = slug;
  shell.current = location.href;
  const page = pages.find((p) => p.slug === slug);
  document.title = page ? `${page.title} · tropes docs` : "tropes docs";
  requestAnimationFrame(scrollToAnchor);
}
addEventListener("popstate", showPage);
showPage();

// One handler for every link between pages: the shell's, the list's, and those inside the markdown,
// which is why neither trope is given `onNavigate`.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest("a");
  if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
  const url = new URL(link.href);
  if (!url.searchParams.has("page") && url.search) return;
  event.preventDefault();
  if (url.href !== location.href) history.pushState(null, "", url);
  showPage();
});
