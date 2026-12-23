import { el, errorLine, hiddenText, setMessage } from "../shared/dom";
import { routedLink } from "../shared/link";
import { keepFocus } from "../shared/keep-focus";
import { renderValue } from "../shared/render-value";
import type { BoardController } from "./core";

export interface BoardRenderer {
  mount<Item>(host: HTMLElement, board: BoardController<Item>): () => void;
}

const visuallyHidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

let count = 0;

interface MenuAction {
  label: string;
  run: () => void;
}

/**
 * The ARIA menu button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/): the
 * button opens a role="menu" and focuses its first item; ↑/↓ (wrapping), Home and End move;
 * Enter or Space picks; Escape closes and returns focus to the button; Tab closes. `onToggle` hears
 * about the menu opening and closing.
 */
function menuButton(id: string, button: HTMLButtonElement, actions: MenuAction[], onToggle: (open: boolean) => void): HTMLElement {
  const menu = el("ul", { id, className: "trope-board__menu", hidden: true });
  menu.setAttribute("role", "menu");
  button.setAttribute("aria-haspopup", "menu");
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", id);

  const items = actions.map((action) => {
    const item = el("button", { type: "button", className: "trope-board__menu-item", tabIndex: -1 }, action.label);
    item.setAttribute("role", "menuitem");
    item.addEventListener("click", () => {
      close(false);
      action.run();
    });
    const li = el("li", {}, item);
    li.setAttribute("role", "none");
    menu.append(li);
    return item;
  });

  function open() {
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    items[0]?.focus();
    onToggle(true);
  }
  function close(returnFocus: boolean) {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (returnFocus) button.focus();
    onToggle(false);
  }

  button.addEventListener("click", () => (menu.hidden ? open() : close(true)));
  button.addEventListener("keydown", (event) => {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && menu.hidden) {
      event.preventDefault();
      open();
      if (event.key === "ArrowUp") items[items.length - 1]?.focus();
    }
  });
  menu.addEventListener("keydown", (event) => {
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => items[(i + items.length) % items.length]?.focus();
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        go(index + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        go(index - 1);
        break;
      case "Home":
        event.preventDefault();
        go(0);
        break;
      case "End":
        event.preventDefault();
        go(items.length - 1);
        break;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        close(true);
        break;
      case "Tab":
        close(false);
        break;
    }
  });
  menu.addEventListener("focusout", (event) => {
    if (!menu.contains(event.relatedTarget as Node) && event.relatedTarget !== button) close(false);
  });
  return menu;
}

/**
 * Columns as labelled <section>s with a heading (label and count) and a list of cards. Each card
 * has a heading title and a Move menu button (move to another column, up, down, to the top or
 * bottom), so every move works by keyboard, screen reader and touch; native drag and drop is
 * there for mice. Moves are announced in a live region and focus follows the card. Unstyled
 * except trope-board* classes.
 */
export const htmlRenderer: BoardRenderer = {
  mount<Item>(host: HTMLElement, board: BoardController<Item>) {
    const { resolved } = board;
    const { config, labels } = resolved;
    const id = `trope-board-${++count}`;

    const root = el("section", { className: "trope-board" });
    root.setAttribute("aria-label", config.title);
    const live = el("div", { className: "trope-board__announce" });
    live.setAttribute("role", "status");
    live.style.cssText = visuallyHidden;
    const columnsEl = el("div", { className: "trope-board__columns" });
    const status = el("p", { className: "trope-board__status" });
    const error = errorLine("trope-board__error");
    root.append(live, error, status, columnsEl);

    let focusAfterMove: string | undefined;
    let lastAnnounced = 0;
    let dragging: string | undefined;
    // Redrawing would close an open menu or drop a dragged card, so it waits until that's over.
    let menuOpen = false;
    let redrawWaiting = false;
    let mounted = true;
    const catchUp = () =>
      setTimeout(() => {
        if (mounted && redrawWaiting) sync();
      });

    const move = (cardId: string, column: string, index: number) => {
      // Only for the redraw this causes: a failure later mustn't pull focus back here.
      focusAfterMove = cardId;
      void board.move(cardId, column, index);
      focusAfterMove = undefined;
    };
    /** Move within the card's column as it is now, which may have changed since the menu was drawn. */
    const moveWithin = (cardId: string, to: (index: number, last: number) => number) => {
      const column = board.columnOf(cardId);
      if (!column) return;
      const ids = board.getState().columns[column]!;
      const last = ids.length - 1;
      move(cardId, column, Math.min(Math.max(to(ids.indexOf(cardId), last), 0), last));
    };

    function renderCard(cardId: string, column: string, index: number, total: number): HTMLElement {
      const item = board.item(cardId)!;
      const title = board.titleOf(cardId);
      const card = el("li", { className: "trope-board__card", draggable: true });
      card.dataset.id = cardId;
      const heading = el("h3", { className: "trope-board__card-title" });
      heading.append(config.cardHref ? routedLink({ href: config.cardHref(cardId) }, config.onNavigate, title) : title);
      card.append(heading);

      const meta = (config.board.meta ?? [])
        .map((key) => renderValue(resolved.field(key), item, title))
        .filter((n): n is Node => n !== null);
      if (meta.length) card.append(el("div", { className: "trope-board__card-meta" }, ...meta));

      const actions: MenuAction[] = [];
      for (const other of resolved.columns) {
        if (other.id !== column) actions.push({ label: labels.moveTo(other.label), run: () => move(cardId, other.id, board.getState().columns[other.id]!.length) });
      }
      if (index > 0) actions.push({ label: labels.moveUp, run: () => moveWithin(cardId, (i) => i - 1) });
      if (index < total - 1) actions.push({ label: labels.moveDown, run: () => moveWithin(cardId, (i) => i + 1) });
      if (index > 1) actions.push({ label: labels.moveTop, run: () => moveWithin(cardId, () => 0) });
      if (index < total - 2) actions.push({ label: labels.moveBottom, run: () => moveWithin(cardId, (_, last) => last) });

      const button = el("button", { type: "button", className: "trope-board__move" }, labels.move, hiddenText(` ${title}`));
      const menu = menuButton(`${id}-menu-${cardId}`, button, actions, (open) => {
        menuOpen = open;
        if (!open) catchUp();
      });
      card.append(el("div", { className: "trope-board__card-actions" }, button, menu));

      card.addEventListener("dragstart", (event) => {
        dragging = cardId;
        event.dataTransfer?.setData("text/plain", cardId);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        card.classList.add("trope-board__card--dragging");
      });
      card.addEventListener("dragend", () => {
        dragging = undefined;
        card.classList.remove("trope-board__card--dragging");
        root.querySelector(".trope-board__placeholder")?.remove();
        catchUp();
      });
      return card;
    }

    /** Where a drop at this pointer height would land in a column's list. */
    function dropIndex(list: HTMLElement, y: number): number {
      const cards = [...list.querySelectorAll<HTMLElement>(".trope-board__card:not(.trope-board__card--dragging)")];
      const i = cards.findIndex((c) => {
        const box = c.getBoundingClientRect();
        return y < box.top + box.height / 2;
      });
      return i < 0 ? cards.length : i;
    }

    function renderColumn(column: (typeof resolved.columns)[number], ids: string[]): HTMLElement {
      const headingId = `${id}-col-${column.id}`;
      const countText = labels.count(ids.length, column.limit);
      const heading = el("h2", { id: headingId, className: "trope-board__column-title" }, column.label, " ", el("span", { className: "trope-board__count" }, countText));
      const list = el("ul", { className: "trope-board__cards" }, ...ids.map((cardId, i) => renderCard(cardId, column.id, i, ids.length)));
      const section = el("section", { className: "trope-board__column" }, heading, list);
      section.setAttribute("aria-labelledby", headingId);
      section.dataset.column = column.id;
      if (column.limit !== undefined && ids.length > column.limit) section.dataset.overLimit = "";
      if (!ids.length) section.append(el("p", { className: "trope-board__empty" }, labels.empty));

      section.addEventListener("dragover", (event) => {
        if (!dragging) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
        const at = dropIndex(list, event.clientY);
        const placeholder = root.querySelector(".trope-board__placeholder") ?? el("li", { className: "trope-board__placeholder" });
        placeholder.setAttribute("aria-hidden", "true");
        const cards = [...list.querySelectorAll(".trope-board__card:not(.trope-board__card--dragging)")];
        list.insertBefore(placeholder, cards[at] ?? null);
      });
      section.addEventListener("drop", (event) => {
        if (!dragging) return;
        event.preventDefault();
        const cardId = dragging;
        dragging = undefined;
        // Land after the card drawn above the drop, wherever that card is in the column now.
        const at = dropIndex(list, event.clientY);
        const drawn = [...list.querySelectorAll<HTMLElement>(".trope-board__card:not(.trope-board__card--dragging)")];
        const ids = board.getState().columns[column.id]!.filter((x) => x !== cardId);
        const above = at ? ids.indexOf(drawn[at - 1]!.dataset.id!) : -1;
        root.querySelector(".trope-board__placeholder")?.remove();
        void board.move(cardId, column.id, above < 0 ? at : above + 1);
        catchUp();
      });
      return section;
    }

    function sync() {
      const state = board.getState();
      const waiting = state.status === "loading" || state.status === "idle";
      setMessage(error, state.error);
      if (waiting) setMessage(status, state.error ? "" : labels.loading);
      else setMessage(status, state.status === "error" ? labels.loadFailed : "");
      root.setAttribute("aria-busy", String(waiting && !state.error));

      if (state.announcement && state.announcement.n !== lastAnnounced) {
        lastAnnounced = state.announcement.n;
        live.textContent = state.announcement.text;
      }

      redrawWaiting = menuOpen || dragging !== undefined;
      if (redrawWaiting) return;
      keepFocus(
        columnsEl,
        () => columnsEl.replaceChildren(...resolved.columns.map((c) => renderColumn(c, state.columns[c.id] ?? []))),
        columnsEl,
      );
      // After a move from the menu, focus the card's Move button in its new place.
      if (focusAfterMove && state.moved === focusAfterMove) {
        columnsEl.querySelector<HTMLElement>(`[data-id="${CSS.escape(focusAfterMove)}"] .trope-board__move`)?.focus();
      }
    }

    const unsubscribe = board.subscribe(sync);
    host.append(root);
    sync();

    return () => {
      mounted = false;
      unsubscribe();
      root.remove();
    };
  },
};
