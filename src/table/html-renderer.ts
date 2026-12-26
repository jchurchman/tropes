import { renderControls } from "../shared/controls";
import { el, errorLine, setMessage } from "../shared/dom";
import { routedLink } from "../shared/link";
import { keepFocus } from "../shared/keep-focus";
import { renderValue } from "../shared/render-value";
import type { TableController } from "./core";

export interface TableRenderer {
  mount<Item>(host: HTMLElement, controller: TableController<Item>): () => void;
}

let instanceCount = 0;

/** Styling hooks for a cell: which field it shows, and that field's type. */
function nameCell(cell: HTMLTableCellElement, column: { key: string; type: string }): HTMLTableCellElement {
  cell.dataset.field = column.key;
  cell.dataset.type = column.type;
  return cell;
}

/**
 * A real <table> with a <caption>, column headers and a row header per row. Sortable headers
 * are buttons and the sorted column carries aria-sort. The table sits in a focusable,
 * labelled scroll region so wide tables can be scrolled by keyboard. Unstyled except for
 * trope-table* class names.
 */
export const htmlRenderer: TableRenderer = {
  mount<Item>(host: HTMLElement, controller: TableController<Item>) {
    const id = `trope-table-${++instanceCount}`;
    const { resolved } = controller;
    const { config, labels, singular, plural, columns, rowHeader, sortable } = resolved;

    const root = el("div", { className: "trope-table" });

    const controls = renderControls({
      id,
      block: "trope-table",
      config,
      resolved,
      labels,
      currentFilters: () => controller.getState().filters,
      options: controller.options,
      onText: controller.setText,
      onFilter: controller.setFilter,
    });
    if (controls.element) root.append(controls.element);

    const error = errorLine("trope-table__error");
    const status = el("p", { className: "trope-table__status" });
    status.setAttribute("role", "status");

    const caption = el("caption", { id: `${id}-caption` }, labels.caption);
    const headers = new Map<string, { th: HTMLTableCellElement; indicator: HTMLElement }>();
    const headRow = el("tr");
    for (const column of columns) {
      const th = el("th", { scope: "col" });
      nameCell(th, column);
      const indicator = el("span", { className: "trope-table__sort-indicator" });
      indicator.setAttribute("aria-hidden", "true");
      if (sortable.has(column.key)) {
        const button = el("button", { type: "button", className: "trope-table__sort" }, column.label, indicator);
        button.addEventListener("click", () => controller.toggleSort(column.key));
        th.append(button);
      } else {
        th.append(column.label);
      }
      headers.set(column.key, { th, indicator });
      headRow.append(th);
    }
    const body = el("tbody");
    const table = el("table", {}, caption, el("thead", {}, headRow), body);

    const scroll = el("div", { className: "trope-table__scroll", tabIndex: 0 }, table);
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-labelledby", caption.id);

    const previous = el("button", { type: "button" }, labels.previous);
    const next = el("button", { type: "button" }, labels.next);
    const pageLabel = el("span", { className: "trope-table__page" });
    previous.addEventListener("click", () => controller.setPage(controller.getState().page - 1));
    next.addEventListener("click", () => controller.setPage(controller.getState().page + 1));
    const pager = el("nav", { className: "trope-table__pager" }, previous, pageLabel, next);
    pager.setAttribute("aria-label", labels.pagination);

    root.append(error, status, scroll);
    if (config.pageSize) root.append(pager);

    function renderRow(item: Item): HTMLTableRowElement {
      const itemId = controller.idOf(item);
      const name = String(rowHeader.read(item) ?? itemId);
      const tr = el("tr");
      tr.dataset.id = itemId;
      for (const column of columns) {
        const value = renderValue(column, item, name);
        if (column === rowHeader) {
          const th = nameCell(el("th", { scope: "row" }), column);
          th.append(config.rowHref ? routedLink({ href: config.rowHref(itemId) }, config.onNavigate, value ?? name) : (value ?? name));
          tr.append(th);
        } else {
          tr.append(nameCell(el("td", {}, ...(value ? [value] : [])), column));
        }
      }
      return tr;
    }

    let lastItems: readonly Item[] | undefined;

    function sync() {
      const state = controller.getState();
      if (state.status === "ready" && state.items !== lastItems) {
        controls.syncOptions();
        lastItems = state.items;
      }
      setMessage(error, state.error);

      for (const [key, { th, indicator }] of headers) {
        const sorted = state.sort?.key === key;
        const direction = state.sort?.direction === "desc" ? "descending" : "ascending";
        if (sorted) th.setAttribute("aria-sort", direction);
        else th.removeAttribute("aria-sort");
        indicator.textContent = sorted ? (direction === "ascending" ? " ▲" : " ▼") : "";
      }

      const waiting = state.status === "idle" || state.status === "loading";
      root.setAttribute("aria-busy", String(waiting && !state.error));
      const total = controller.rows().length;
      let message = total ? labels.count(total, singular, plural) : labels.empty;
      if (waiting) message = state.error ? "" : labels.loading;
      else if (state.status === "error") message = labels.loadFailed;
      if (status.textContent !== message) status.textContent = message;
      if (state.status === "error") return;

      keepFocus(body, () => body.replaceChildren(...controller.pageRows().map(renderRow)), scroll);

      const pages = controller.pageCount();
      pageLabel.textContent = waiting ? "" : labels.page(state.page, pages);
      previous.disabled = waiting || state.page <= 1;
      next.disabled = waiting || state.page >= pages;
    }

    const unsubscribe = controller.subscribe(sync);
    sync();
    host.append(root);

    return () => {
      unsubscribe();
      root.remove();
    };
  },
};
