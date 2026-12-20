import { el } from "../shared/dom";
import type { ResolvedField } from "./config";
import type { ListDetailController } from "./core";
import type { ListDetailRenderer, Navigation } from "./renderer";

let instanceCount = 0;

/** Render one field value as HTML, by its type. Returns null for empty values. */
export function renderValue<Item>(field: ResolvedField<Item>, item: Item, title: string): Node | null {
  const value = field.read(item);
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value) && value.length === 0) return null;

  switch (field.type) {
    case "longtext":
      return el(
        "div",
        { className: "trope-ld__longtext" },
        ...String(value)
          .split(/\n\s*\n/)
          .map((para) => el("p", {}, para.trim())),
      );
    case "number":
      return document.createTextNode(typeof value === "number" ? value.toLocaleString() : String(value));
    case "date": {
      const date = value instanceof Date ? value : new Date(String(value));
      if (Number.isNaN(date.getTime())) return document.createTextNode(String(value));
      const time = el("time", { dateTime: date.toISOString().slice(0, 10) });
      time.textContent = date.toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });
      return time;
    }
    case "url":
      return el("a", { href: String(value) }, String(value).replace(/^https?:\/\//, ""));
    case "image":
      return el("img", { src: String(value), alt: title, loading: "lazy" });
    case "tags":
      return el(
        "ul",
        { className: "trope-ld__tags" },
        ...(Array.isArray(value) ? value : [value]).map((tag) => el("li", {}, String(tag))),
      );
    case "boolean":
      return document.createTextNode(value ? "Yes" : "No");
    default:
      return document.createTextNode(String(value));
  }
}

/**
 * Plain semantic HTML. The list is a <ul> of real links (so they open in new tabs, work for
 * crawlers and agents, and degrade without JS); the detail is an <article> with a <dl> of fields.
 * Focus moves to the detail heading on open and back to the row on close. Unstyled except for
 * trope-ld* class names the host page can target.
 */
export const htmlRenderer: ListDetailRenderer = {
  mount<Item>(host: HTMLElement, controller: ListDetailController<Item>, nav: Navigation) {
    const id = `trope-ld-${++instanceCount}`;
    const { resolved } = controller;
    const { config, labels, singular, plural } = resolved;
    const { list } = config;

    const root = el("div", { className: "trope-ld" });
    root.dataset.collection = plural;

    // --- list view ---
    const listView = el("section", { className: "trope-ld__list-view" });
    listView.setAttribute("aria-label", plural);

    const controls = el("div", { className: "trope-ld__controls" });
    controls.setAttribute("role", "search");
    if (list.search?.length) {
      const input = el("input", { type: "search", id: `${id}-search`, name: "q" });
      input.addEventListener("input", () => controller.setText(input.value));
      controls.append(
        el("div", { className: "trope-ld__control" }, el("label", { htmlFor: input.id }, labels.search), input),
      );
    }
    const selects = new Map<string, HTMLSelectElement>();
    for (const key of list.filters ?? []) {
      const select = el("select", { id: `${id}-filter-${key}`, name: key });
      select.addEventListener("change", () => controller.setFilter(key, select.value));
      selects.set(key, select);
      controls.append(
        el(
          "div",
          { className: "trope-ld__control" },
          el("label", { htmlFor: select.id }, resolved.field(key).label),
          select,
        ),
      );
    }
    if (controls.childElementCount) listView.append(controls);

    const status = el("p", { className: "trope-ld__status" });
    status.setAttribute("role", "status");
    const rows = el("ul", { className: "trope-ld__list" });
    listView.append(status, rows);

    // --- detail view ---
    const detail = el("article", { className: "trope-ld__detail", hidden: true });
    const back = el("a", { className: "trope-ld__back", href: nav.hrefFor(null) }, labels.back);
    back.addEventListener("click", (event) => {
      if (isPlainClick(event)) {
        event.preventDefault();
        controller.select(null);
      }
    });
    const detailBody = el("div", { className: "trope-ld__detail-body" });
    detail.append(el("p", {}, back), detailBody);

    root.append(listView, detail);

    function syncOptions() {
      for (const [key, select] of selects) {
        const current = controller.getState().query.filters[key] ?? "";
        select.replaceChildren(
          el("option", { value: "" }, labels.allOption),
          ...controller.options(key).map((value) => el("option", { value, selected: value === current }, value)),
        );
      }
    }

    function renderRow(item: Item): HTMLElement {
      const itemId = controller.idOf(item);
      const title = String(resolved.field(list.title).read(item) ?? itemId);
      const link = el("a", { className: "trope-ld__row", href: nav.hrefFor(itemId) });
      link.dataset.id = itemId;
      link.addEventListener("click", (event) => {
        if (isPlainClick(event)) {
          event.preventDefault();
          controller.select(itemId);
        }
      });
      if (list.image) {
        const image = renderValue(resolved.field(list.image), item, "");
        if (image) link.append(image); // decorative here: the title is right next to it
      }
      link.append(el("span", { className: "trope-ld__title" }, title));
      if (list.subtitle) {
        const subtitle = renderValue(resolved.field(list.subtitle), item, title);
        if (subtitle) link.append(el("span", { className: "trope-ld__subtitle" }, subtitle));
      }
      const meta = (list.meta ?? [])
        .map((key) => renderValue(resolved.field(key), item, title))
        .filter((node): node is Node => node !== null);
      if (meta.length) link.append(el("span", { className: "trope-ld__meta" }, ...meta));
      return el("li", {}, link);
    }

    function renderDetail(item: Item | undefined) {
      if (!item) {
        detailBody.replaceChildren(el("p", { className: "trope-ld__status" }, labels.notFound));
        return;
      }
      const title = String(resolved.field(list.title).read(item) ?? controller.idOf(item));
      const heading = el("h2", { className: "trope-ld__heading", tabIndex: -1 }, title);
      const dl = el("dl", { className: "trope-ld__fields" });
      for (const field of resolved.detailFields) {
        const value = renderValue(field, item, title);
        if (!value) continue;
        const group = el("div", { className: `trope-ld__field trope-ld__field--${field.type}` });
        group.dataset.field = field.key;
        group.append(el("dt", {}, field.label), el("dd", {}, value));
        dl.append(group);
      }
      detailBody.replaceChildren(heading, dl);
    }

    let lastStatus = controller.getState().status;
    let lastSelected = controller.getState().selectedId;
    let firstSync = true;

    function sync() {
      const state = controller.getState();
      if (state.status !== lastStatus && state.status === "ready") syncOptions();

      const open = state.selectedId !== null;
      listView.hidden = open;
      detail.hidden = !open;

      if (state.status === "loading" || state.status === "idle") status.textContent = labels.loading;
      else if (state.status === "error") status.textContent = labels.loadFailed;
      else {
        const visible = controller.visible();
        status.textContent = visible.length ? labels.count(visible.length, singular, plural) : labels.empty;
        rows.replaceChildren(...visible.map(renderRow));
      }

      if (open && state.status === "ready") renderDetail(controller.selected());
      root.setAttribute("aria-busy", String(state.status === "loading"));

      // Move focus only on user navigation, not on first paint or a background load.
      if (!firstSync && state.selectedId !== lastSelected && state.status === "ready") {
        if (open) detailBody.querySelector<HTMLElement>(".trope-ld__heading")?.focus();
        else if (lastSelected) {
          rows.querySelector<HTMLElement>(`a[data-id="${CSS.escape(lastSelected)}"]`)?.focus();
        }
      }
      lastStatus = state.status;
      lastSelected = state.selectedId;
      firstSync = false;
    }

    const unsubscribe = controller.subscribe(sync);
    if (controller.getState().status === "ready") syncOptions();
    sync();
    host.append(root);

    return () => {
      unsubscribe();
      root.remove();
    };
  },
};

/** A left click without modifier keys: anything else should keep the browser's link behavior. */
function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
