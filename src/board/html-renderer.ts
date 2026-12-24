import { renderControls } from "../shared/controls";
import { el, errorLine, hiddenText, setMessage } from "../shared/dom";
import { routedLink } from "../shared/link";
import { keepFocus } from "../shared/keep-focus";
import { renderFields, renderValue } from "../shared/render-value";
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
 * Put an open menu under its button, or above when there's more room there, inside the window.
 * It's set on the element because a popover's default place is the middle of the window.
 */
function placeMenu(menu: HTMLElement, button: HTMLElement) {
  const { clientWidth, clientHeight } = document.documentElement;
  const at = button.getBoundingClientRect();
  const height = menu.scrollHeight + menu.offsetHeight - menu.clientHeight;
  const below = clientHeight - at.bottom;
  const goBelow = height <= below || below >= at.top;
  const room = Math.max(goBelow ? below : at.top, 0);
  const top = goBelow ? at.bottom : at.top - Math.min(height, room);
  const left = Math.max(Math.min(at.left, clientWidth - menu.offsetWidth), 0);
  Object.assign(menu.style, { position: "fixed", inset: "auto", margin: "0", boxSizing: "border-box" });
  Object.assign(menu.style, { top: `${top}px`, left: `${left}px`, maxHeight: `${room}px`, overflowY: "auto" });
}

/**
 * The ARIA menu button pattern (https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/): the
 * button opens a role="menu" and focuses its first item; ↑/↓ (wrapping), Home and End move;
 * Enter or Space picks; Escape closes and returns focus to the button; Tab closes. The menu is a
 * popover, so no scroll container clips it. `onToggle` hears about the menu opening and closing.
 */
function menuButton(id: string, button: HTMLButtonElement, actions: MenuAction[], onToggle: (open: boolean) => void): HTMLElement {
  const menu = el("ul", { id, className: "trope-board__menu", hidden: true });
  menu.setAttribute("popover", "manual");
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

  let stopFollowing: AbortController | undefined;
  function follow(event: Event) {
    if (!button.isConnected) stopFollowing?.abort();
    else if (event.target !== menu) placeMenu(menu, button);
  }

  function open() {
    menu.hidden = false;
    menu.showPopover?.();
    placeMenu(menu, button);
    stopFollowing = new AbortController();
    const { signal } = stopFollowing;
    window.addEventListener("scroll", follow, { capture: true, passive: true, signal });
    window.addEventListener("resize", follow, { signal });
    button.setAttribute("aria-expanded", "true");
    items[0]?.focus();
    onToggle(true);
  }
  function close(returnFocus: boolean) {
    if (menu.hidden) return;
    stopFollowing?.abort();
    menu.hidden = true;
    menu.hidePopover?.();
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
    const controls = renderControls({
      id,
      block: "trope-board",
      config,
      resolved,
      labels,
      currentFilters: () => board.getState().filters,
      options: board.options,
      onText: board.setText,
      onFilter: board.setFilter,
    });
    const results = el("p", { className: "trope-board__results" });
    results.setAttribute("role", "status");
    root.append(live, error, status, ...(controls.element ? [controls.element, results] : []), columnsEl);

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
    /** Where each move within the card's column would put it. Up and down go past a card people can see. */
    function movesWithin(cardId: string, column: string) {
      const ids = board.getState().columns[column]!;
      const seen = board.visible(column);
      const at = seen.indexOf(cardId);
      const past = (neighbour: string | undefined) => (at < 0 || neighbour === undefined ? undefined : ids.indexOf(neighbour));
      return { index: ids.indexOf(cardId), top: 0, bottom: ids.length - 1, up: past(seen[at - 1]), down: past(seen[at + 1]) };
    }
    /** Worked out again when picked: the column may have changed since the menu was drawn. */
    const moveWithin = (cardId: string, to: "up" | "down" | "top" | "bottom") => {
      const column = board.columnOf(cardId);
      if (!column) return;
      const index = movesWithin(cardId, column)[to];
      if (index !== undefined) move(cardId, column, index);
    };

    function renderCard(cardId: string, column: string): HTMLElement {
      const item = board.item(cardId)!;
      const title = board.titleOf(cardId);
      const card = el("li", { className: "trope-board__card", draggable: true });
      card.dataset.id = cardId;
      const heading = el("h3", { className: "trope-board__card-title" });
      const drawn = renderValue(resolved.field(config.board.title), item, title) ?? title;
      heading.append(config.cardHref ? routedLink({ href: config.cardHref(cardId) }, config.onNavigate, drawn) : drawn);
      card.append(heading);

      const meta = renderFields(resolved, config.board.meta ?? [], item, title, "div");
      if (meta.length) card.append(el("div", { className: "trope-board__card-meta" }, ...meta));

      const actions: MenuAction[] = [];
      for (const other of resolved.columns) {
        if (other.id !== column) actions.push({ label: labels.moveTo(other.label), run: () => move(cardId, other.id, board.getState().columns[other.id]!.length) });
      }
      const { index, top, bottom, up, down } = movesWithin(cardId, column);
      if (up !== undefined) actions.push({ label: labels.moveUp, run: () => moveWithin(cardId, "up") });
      if (down !== undefined) actions.push({ label: labels.moveDown, run: () => moveWithin(cardId, "down") });
      if (index !== top && up !== top) actions.push({ label: labels.moveTop, run: () => moveWithin(cardId, "top") });
      if (index !== bottom && down !== bottom) actions.push({ label: labels.moveBottom, run: () => moveWithin(cardId, "bottom") });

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
      const seen = board.visible(column.id);
      const countText = board.filtering() ? labels.countShown(seen.length, ids.length, column.limit) : labels.count(ids.length, column.limit);
      const heading = el("h2", { id: headingId, className: "trope-board__column-title" }, column.label, " ", el("span", { className: "trope-board__count" }, countText));
      const list = el("ul", { className: "trope-board__cards" }, ...seen.map((cardId) => renderCard(cardId, column.id)));
      const section = el("section", { className: "trope-board__column" }, heading, list);
      section.setAttribute("aria-labelledby", headingId);
      section.dataset.column = column.id;
      if (column.limit !== undefined && ids.length > column.limit) section.dataset.overLimit = "";
      if (!seen.length) section.append(el("p", { className: "trope-board__empty" }, ids.length ? labels.noMatches : labels.empty));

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
        const cardAbove = drawn[at - 1]?.dataset.id;
        const above = cardAbove === undefined ? -1 : ids.indexOf(cardAbove);
        root.querySelector(".trope-board__placeholder")?.remove();
        // Dropped back where it was: hidden cards in between mustn't turn that into a move.
        const seen = board.visible(column.id);
        const same = seen.includes(cardId) && seen[seen.indexOf(cardId) - 1] === cardAbove;
        if (!same) void board.move(cardId, column.id, above < 0 ? at : above + 1);
        catchUp();
      });
      return section;
    }

    function sync() {
      const state = board.getState();
      const waiting = state.status === "loading" || state.status === "idle";
      setMessage(error, state.error);
      if (state.status === "ready") controls.syncOptions();
      const found = state.status === "ready" && board.filtering() ? labels.results(resolved.columns.reduce((n, c) => n + board.visible(c.id).length, 0)) : "";
      if (results.textContent !== found) results.textContent = found;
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
