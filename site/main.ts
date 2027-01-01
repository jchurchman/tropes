import { defineListDetailElement, type TropeListDetailElement } from "../src/list-detail";
import { defineShellElement, type TropeShellElement } from "../src/shell";
import { buildSite } from "./docs";

const raw = import.meta.glob(["../README.md", "../docs/**/*.md"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const files = Object.fromEntries(Object.entries(raw).map(([key, md]) => [key.replace(/^\.\.\//, ""), md]));
const site = buildSite(files, import.meta.env.BASE_URL);

// Links from before each page had its own address.
const old = new URL(location.href).searchParams.get("page");
if (old && site.pages.some((page) => page.slug === old)) location.replace(site.href(old) + location.hash);

const pageAt = (path: string) => site.pages.find((page) => site.href(page.slug) === path.replace(/\/?(index\.html)?$/, "/"));

const shell = document.querySelector<TropeShellElement>("trope-shell")!;
const list = document.querySelector<TropeListDetailElement>("trope-list-detail")!;
const prebuilt = shell.querySelector("[data-trope-server]") !== null;

function scrollToAnchor() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) document.getElementById(id)?.scrollIntoView();
}

// The URL decides which page is open: show it, mark it in the nav, and retitle the tab.
function showPage() {
  const page = pageAt(location.pathname);
  list.openId = page?.slug ?? null;
  shell.current = location.href;
  document.title = site.title(page);
}
addEventListener("popstate", () => {
  showPage();
  requestAnimationFrame(scrollToAnchor);
});

defineShellElement();
defineListDetailElement();
showPage();
shell.config = site.shell;
list.config = site.list;
// On a prebuilt page the browser has already been to the #section.
if (!prebuilt) requestAnimationFrame(scrollToAnchor);

// One handler for every link between pages: the shell's, the list's, and those inside the markdown,
// which is why neither trope is given `onNavigate`.
document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest("a");
  if (!link || link.target || link.origin !== location.origin) return;
  if (link.pathname === location.pathname) {
    if (!link.hash) event.preventDefault(); // already here; a #section is the browser's to go to
    return;
  }
  if (!pageAt(link.pathname) && link.pathname !== site.href(null)) return;
  event.preventDefault();
  history.pushState(null, "", link.href);
  showPage();
  requestAnimationFrame(scrollToAnchor);
});
