import { defineDetail, defineDetailElement, type TropeDetailElement } from "../src/detail";
import { confirm } from "../src/dialog";
import { defineTable, defineTableElement, type TropeTableElement } from "../src/table";
import { pretendApi } from "./api";
import { projects as seed, projectsCollection, type Project } from "./projects";

defineTableElement();
defineDetailElement();

// The page holds the data and the URL. The table and the detail page share one collection config.
const api = pretendApi<Project>(seed, "slug");
const listPage = document.querySelector<HTMLElement>("#list-page")!;
const detailPage = document.querySelector<HTMLElement>("#detail-page")!;
const table = document.querySelector<TropeTableElement>("#projects")!;
const detail = document.querySelector<TropeDetailElement>("#project")!;

const hrefFor = (slug: string | null) => (slug ? `?project=${encodeURIComponent(slug)}` : location.pathname);
async function navigate(href: string) {
  if (!(await mayLeave())) return;
  history.pushState(null, "", href);
  void show(true);
}

const askToDiscard = () =>
  confirm({ title: "Discard your changes?", confirmLabel: "Discard", cancelLabel: "Keep editing", destructive: true });
/** Ask before leaving an edit form with changes, and close it if the answer is yes. */
async function mayLeave() {
  if (detail.unsaved && !(await askToDiscard())) return false;
  detail.controller?.stopEditing();
  return true;
}
const warn = (event: Event) => event.preventDefault(); // the browser shows its own "Leave site?"

table.config = defineTable({
  ...projectsCollection,
  items: undefined,
  columns: ["name", "status", "started"],
  rowHref: hrefFor,
  onNavigate: navigate,
});

detail.config = defineDetail<Project>({
  ...projectsCollection,
  title: "name",
  heading: 1,
  detail: { body: "description", fields: ["tagline", "status", "started", "stack", "repo"] },
  back: { href: hrefFor(null), label: "All projects" },
  onNavigate: navigate,
  edit: {
    onSave: async (project, values) => {
      const saved = await api.save({ ...project, ...values } as Project);
      detail.item = saved;
      void loadList();
    },
    confirmDiscard: askToDiscard,
  },
  onUnsaved: (unsaved) => (unsaved ? addEventListener("beforeunload", warn) : removeEventListener("beforeunload", warn)),
});

async function loadList() {
  table.items = await api.list();
}

let shown: string | null = null;
/** Show what the URL says. After an in-page navigation, focus moves to the new page's heading. */
async function show(navigated: boolean) {
  const slug = new URL(location.href).searchParams.get("project");
  listPage.hidden = slug !== null;
  detailPage.hidden = slug === null;
  if (slug === shown) return;
  const leaving = shown;
  shown = slug;
  if (slug === null) {
    if (navigated) table.querySelector<HTMLElement>(`tr[data-id="${CSS.escape(leaving ?? "")}"] a`)?.focus();
    return;
  }
  detail.item = undefined;
  detail.error = undefined;
  if (navigated) detail.focus(); // the heading, as soon as the project arrives
  try {
    const project = await api.get(slug);
    if (shown === slug) detail.item = project;
  } catch {
    detail.error = "Couldn't load the project.";
  }
}

addEventListener("popstate", async () => {
  if (await mayLeave()) void show(true);
  else history.pushState(null, "", hrefFor(shown)); // the browser already changed the URL
});
void show(false);
void loadList();
