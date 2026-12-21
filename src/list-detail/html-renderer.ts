import { el, errorLine, setMessage } from "../shared/dom";
import { routedLink } from "../shared/link";
import { keepFocus } from "../shared/keep-focus";
import { renderControls } from "../shared/controls";
import { createFormController } from "../form/core";
import { htmlRenderer as formRenderer } from "../form/html-renderer";
import { renderValue } from "../shared/render-value";
import { editForm } from "./edit";
import type { ListDetailController } from "./core";
import type { ListDetailRenderer } from "./renderer";

let instanceCount = 0;

/**
 * Plain semantic HTML. The list is a <ul> of real links (so they open in new tabs, work for
 * crawlers and agents, and degrade without JS); the detail is an <article> with a <dl> of fields.
 * Focus moves to the detail heading on open and back to the row on close. Unstyled except for
 * trope-ld* class names the host page can target.
 */
export const htmlRenderer: ListDetailRenderer = {
  mount<Item>(host: HTMLElement, controller: ListDetailController<Item>) {
    const id = `trope-ld-${++instanceCount}`;
    const { resolved } = controller;
    const { config, labels, singular, plural } = resolved;
    const { list } = config;

    // Someone followed one of our links, so the next change of openId is their doing.
    let followed = false;
    const onNavigate = config.onNavigate && ((href: string) => {
      followed = true;
      config.onNavigate!(href);
    });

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
    const back = routedLink({ className: "trope-ld__back", href: config.itemHref(null) }, onNavigate, labels.back);
    const detailBody = el("div", { className: "trope-ld__detail-body" });
    const notice = el("p", { className: "trope-ld__notice" });
    notice.setAttribute("role", "status");
    detail.append(el("p", {}, back), notice, detailBody);
    let unmountForm: (() => void) | undefined;

    // Above both views, since an item can be open before any items have arrived.
    const error = errorLine("trope-ld__error");
    root.append(error, listView, detail);

    function renderRow(item: Item): HTMLElement {
      const itemId = controller.idOf(item);
      const title = String(resolved.field(list.title).read(item) ?? itemId);
      const link = routedLink({ className: "trope-ld__row", href: config.itemHref(itemId) }, onNavigate);
      link.dataset.id = itemId;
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

    /** Without an item, shows `instead`: that it's loading, or that there's no such item. */
    function renderDetail(item: Item | undefined, editing: boolean, instead: string) {
      unmountForm?.();
      unmountForm = undefined;
      if (!item) {
        detailBody.replaceChildren(...(instead ? [el("p", { className: "trope-ld__status" }, instead)] : []));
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

    let lastOpenId = controller.getState().openId;
    let lastEditing = false;
    let lastItems: readonly Item[] | undefined;
    let lastItem: Item | undefined;
    let lastInstead = "";
    let firstSync = true;

    function sync() {
      const state = controller.getState();
      if (state.status === "ready" && state.items !== lastItems) controls.syncOptions();
      setMessage(error, state.error);

      const open = state.openId != null;
      listView.hidden = open;
      detail.hidden = !open;
      back.href = config.itemHref(null); // it may carry the app's own state, as the rows' links may

      const waiting = state.status === "idle" || state.status === "loading";
      root.setAttribute("aria-busy", String(waiting && !state.error));
      let message = "";
      if (waiting) message = state.error ? "" : labels.loading;
      else if (state.status === "error") message = labels.loadFailed;
      const ready = state.status === "ready";
      const visible = controller.visible();
      const summary = visible.length ? labels.count(visible.length, singular, plural) : labels.empty;
      if (status.textContent !== (ready ? summary : message)) status.textContent = ready ? summary : message;
      if (state.status !== "error") keepFocus(rows, () => rows.replaceChildren(...visible.map(renderRow)), listView);

      // Redraw the detail only when what it shows changes. An edit form is never redrawn while it's
      // open, whatever happens to the items, so nothing typed is lost.
      const item = controller.openItem();
      const instead = item ? "" : ready ? labels.notFound : message;
      const sameView = !firstSync && state.openId === lastOpenId && state.editing === lastEditing;
      const same = sameView && (state.editing || (item === lastItem && instead === lastInstead));
      if (open && !same) keepFocus(detailBody, () => renderDetail(item, state.editing, instead), detail);
      if (notice.textContent !== (state.notice ?? "")) notice.textContent = state.notice ?? "";

      // Into the edit form's first field; back to the Edit button when editing ends.
      if (!firstSync && state.openId === lastOpenId && state.editing !== lastEditing) {
        const target = state.editing
          ? detailBody.querySelector<HTMLElement>(".trope-form input, .trope-form textarea, .trope-form select")
          : detailBody.querySelector<HTMLElement>(".trope-ld__edit");
        target?.focus();
      }

      // Move focus only when someone navigates, not on first paint, a background load, or the app
      // saying for the first time which item is open.
      const navigated = !firstSync && state.openId !== lastOpenId && (lastOpenId !== undefined || followed);
      if (state.openId !== lastOpenId) followed = false;
      if (navigated && state.status === "ready") {
        if (open) detailBody.querySelector<HTMLElement>(".trope-ld__heading")?.focus();
        else if (lastOpenId) {
          rows.querySelector<HTMLElement>(`a[data-id="${CSS.escape(lastOpenId)}"]`)?.focus();
        }
      }
      lastOpenId = state.openId;
      lastEditing = state.editing;
      lastItems = state.items;
      lastItem = item;
      lastInstead = instead;
      firstSync = false;
    }

    const unsubscribe = controller.subscribe(sync);
    sync();
    host.append(root);

    return () => {
      unmountForm?.();
      unsubscribe();
      root.remove();
    };
  },
};
