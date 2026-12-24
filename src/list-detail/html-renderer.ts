import { el, errorLine, setMessage } from "../shared/dom";
import { routedLink } from "../shared/link";
import { keepFocus } from "../shared/keep-focus";
import { renderControls } from "../shared/controls";
import { renderFields, renderValue } from "../shared/render-value";
import { detailView } from "../detail/view";
import type { ListDetailController } from "./core";
import type { ListDetailRenderer } from "./renderer";

let instanceCount = 0;

/**
 * Plain semantic HTML. The list is a <ul> of real links (so they open in new tabs, work for
 * crawlers and agents, and degrade without JS); the detail is an <article> with a <dl> of fields.
 * Focus moves to the detail heading on open and back to the row on close, and focus() moves it there. Unstyled except for
 * trope-ld* class names the host page can target.
 */
export const htmlRenderer: ListDetailRenderer = {
  mount<Item>(host: HTMLElement, controller: ListDetailController<Item>) {
    const id = `trope-ld-${++instanceCount}`;
    const { resolved } = controller;
    const { config, labels, singular, plural } = resolved;
    const { list } = config;

    const { onNavigate } = config;

    const root = el("div", { className: "trope-ld" });
    root.dataset.collection = plural;

    // --- list view ---
    const listView = el("section", { className: "trope-ld__list-view", tabIndex: -1 });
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
    const view = detailView(resolved.view, "trope-ld", controller);
    const notice = el("p", { className: "trope-ld__notice" });
    notice.setAttribute("role", "status");
    detail.append(el("p", {}, back), notice, view.element);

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
      link.append(el("span", { className: "trope-ld__title" }, renderValue(resolved.field(list.title), item, title) ?? title));
      if (list.subtitle) {
        const subtitle = renderValue(resolved.field(list.subtitle), item, title);
        if (subtitle) link.append(el("span", { className: "trope-ld__subtitle" }, subtitle));
      }
      const meta = renderFields(resolved, list.meta ?? [], item, title, "span");
      if (meta.length) link.append(el("span", { className: "trope-ld__meta" }, ...meta.flatMap((node, i) => (i ? [" ", node] : [node]))));
      return el("li", {}, link);
    }

    let lastOpenId = controller.getState().openId;
    let lastEditing = false;
    let lastItems: readonly Item[] | undefined;
    let lastItem: Item | undefined;
    let lastInstead = "";
    let firstSync = true;
    let focusWanted = false;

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
      const missing = !item && ready;
      const instead = item ? "" : missing ? labels.notFound : message;
      const sameView = !firstSync && state.openId === lastOpenId && state.editing === lastEditing;
      const same = sameView && (state.editing || (item === lastItem && instead === lastInstead));
      if (open && !same) {
        keepFocus(
          view.element,
          () => view.show(item ? { item, editing: state.editing } : missing ? { missing: true } : { message }),
          detail,
        );
      }
      if (notice.textContent !== (state.notice ?? "")) notice.textContent = state.notice ?? "";

      // Into the edit form's first field; back to the Edit button when editing ends.
      if (!firstSync && state.openId === lastOpenId && state.editing !== lastEditing) {
        if (state.editing) view.focusFirstField();
        else view.focusEditButton();
      }

      // Move focus when the open item changes, but not when the app first says which one is open: that's
      // where the page starts. focus() is for the app to ask.
      const navigated = !firstSync && state.openId !== lastOpenId && lastOpenId !== undefined;
      if (navigated && state.status === "ready") {
        if (open) view.focusHeading();
        else if (lastOpenId) {
          rows.querySelector<HTMLElement>(`a[data-id="${CSS.escape(lastOpenId)}"]`)?.focus();
        }
      }
      if (focusWanted && root.isConnected && (!open || !waiting)) {
        focusWanted = false;
        if (!open || !view.focusHeading()) listView.focus();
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

    return {
      focus() {
        focusWanted = true;
        sync();
      },
      unmount() {
        view.unmount();
        unsubscribe();
        root.remove();
      },
    };
  },
};
