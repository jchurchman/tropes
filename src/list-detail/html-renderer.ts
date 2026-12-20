import { el } from "../shared/dom";
import { renderControls } from "../shared/controls";
import { createFormController } from "../form/core";
import { htmlRenderer as formRenderer } from "../form/html-renderer";
import { renderValue } from "../shared/render-value";
import { editForm } from "./edit";
import type { ListDetailController } from "./core";
import type { ListDetailRenderer, Navigation } from "./renderer";

let instanceCount = 0;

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

    const controls = renderControls({
      id,
      block: "trope-ld",
      config,
      resolved,
      labels,
      currentFilters: () => controller.getState().query.filters,
      options: controller.options,
      onText: controller.setText,
      onFilter: controller.setFilter,
    });
    if (controls.element) listView.append(controls.element);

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
    const notice = el("p", { className: "trope-ld__notice" });
    notice.setAttribute("role", "status");
    detail.append(el("p", {}, back), notice, detailBody);
    let unmountForm: (() => void) | undefined;

    root.append(listView, detail);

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

    function renderDetail(item: Item | undefined, editing: boolean) {
      unmountForm?.();
      unmountForm = undefined;
      if (!item) {
        detailBody.replaceChildren(el("p", { className: "trope-ld__status" }, labels.notFound));
        return;
      }
      const title = String(resolved.field(list.title).read(item) ?? controller.idOf(item));
      const heading = el("h2", { className: "trope-ld__heading", tabIndex: -1 }, title);
      const parts: Node[] = [heading];

      if (editing) {
        const formHost = el("div", { className: "trope-ld__edit-form" });
        const form = createFormController(
          editForm(resolved, item, (values) => controller.save(values), controller.stopEditing),
        );
        unmountForm = formRenderer.mount(formHost, form);
        detailBody.replaceChildren(heading, formHost);
        return;
      }

      if (config.edit) {
        const edit = el("button", { type: "button", className: "trope-ld__edit" }, labels.edit);
        edit.addEventListener("click", controller.edit);
        parts.push(el("p", {}, edit));
      }
      const bodyKey = config.detail?.body;
      if (bodyKey) {
        const body = renderValue(resolved.field(bodyKey), item, title);
        if (body) parts.push(el("div", { className: "trope-ld__body" }, body));
      }
      const dl = el("dl", { className: "trope-ld__fields" });
      for (const field of resolved.detailFields) {
        const value = renderValue(field, item, title);
        if (!value) continue;
        const group = el("div", { className: `trope-ld__field trope-ld__field--${field.type}` });
        group.dataset.field = field.key;
        group.append(el("dt", {}, field.label), el("dd", {}, value));
        dl.append(group);
      }
      if (dl.childElementCount) parts.push(dl);
      detailBody.replaceChildren(...parts);
    }

    let lastStatus = controller.getState().status;
    let lastSelected = controller.getState().selectedId;
    let lastEditing = false;
    let lastItems: readonly Item[] | undefined;
    let firstSync = true;

    function sync() {
      const state = controller.getState();
      if (state.status !== lastStatus && state.status === "ready") controls.syncOptions();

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

      // Rebuild the detail only when what it shows changes, so an open edit form survives other
      // updates (and keeps what's been typed).
      const detailChanged =
        state.selectedId !== lastSelected || state.editing !== lastEditing || state.items !== lastItems;
      if (open && state.status === "ready" && (detailChanged || firstSync)) {
        renderDetail(controller.selected(), state.editing);
      }
      notice.textContent = state.notice ?? "";
      root.setAttribute("aria-busy", String(state.status === "loading"));

      // Into the edit form's first field; back to the Edit button when editing ends.
      if (!firstSync && state.selectedId === lastSelected && state.editing !== lastEditing) {
        const target = state.editing
          ? detailBody.querySelector<HTMLElement>(".trope-form input, .trope-form textarea, .trope-form select")
          : detailBody.querySelector<HTMLElement>(".trope-ld__edit");
        target?.focus();
      }

      // Move focus only on user navigation, not on first paint or a background load.
      if (!firstSync && state.selectedId !== lastSelected && state.status === "ready") {
        if (open) detailBody.querySelector<HTMLElement>(".trope-ld__heading")?.focus();
        else if (lastSelected) {
          rows.querySelector<HTMLElement>(`a[data-id="${CSS.escape(lastSelected)}"]`)?.focus();
        }
      }
      lastStatus = state.status;
      lastSelected = state.selectedId;
      lastEditing = state.editing;
      lastItems = state.items;
      firstSync = false;
    }

    const unsubscribe = controller.subscribe(sync);
    if (controller.getState().status === "ready") controls.syncOptions();
    sync();
    host.append(root);

    return () => {
      unmountForm?.();
      unsubscribe();
      root.remove();
    };
  },
};

/** A left click without modifier keys: anything else should keep the browser's link behavior. */
function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
