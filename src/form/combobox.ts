import { el } from "../shared/dom";
import type { Option } from "./config";

export interface ComboboxSetup {
  /** A labelled text input. The combobox takes it over; focus never leaves it. */
  input: HTMLInputElement;
  /** Finds options for what's been typed. Called with "" to list everything. */
  source: (query: string) => Option[] | Promise<Option[]>;
  /** An option was picked (Enter, click). */
  onSelect: (option: Option) => void;
  /** The text changed by typing. */
  onText: (text: string) => void;
  labels: { noResults: string; results: (n: number) => string };
  /** Wait this long after typing before asking an async source. Default 150ms. */
  debounce?: number;
  /**
   * "popup" (default): the list opens while you search and closes when you pick or leave.
   * "inline": the list is always shown and the best match is highlighted, so Enter picks it at
   * once; Escape is left to whatever holds the input (a command palette's dialog).
   */
  mode?: "popup" | "inline";
}

export interface Combobox {
  /** The wrapper to insert where the input was; it holds the input, the listbox and a status region. */
  element: HTMLElement;
  /** Search again for the input's current text now (e.g. after the options changed). */
  refresh(): Promise<void>;
  close(): void;
  destroy(): void;
}

let count = 0;

const visuallyHidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

/**
 * The ARIA combobox pattern with a listbox popup and list autocomplete
 * (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Focus stays in the input; the highlighted
 * option is announced through aria-activedescendant. ↓/↑ open the list and move through it
 * (wrapping), Alt+↓ opens it without moving, Enter picks the highlighted option, Escape closes
 * the list or, when it's closed, clears the text. Tab leaves normally; options are never tab
 * stops. The number of matches is announced in a status region.
 */
export function attachCombobox(setup: ComboboxSetup): Combobox {
  const { input, labels } = setup;
  const id = `trope-combobox-${++count}`;
  const listbox = el("ul", { id: `${id}-listbox`, className: "trope-combobox__listbox", hidden: true });
  listbox.setAttribute("role", "listbox");
  const label = input.labels?.[0];
  if (label) {
    label.id ||= `${id}-label`;
    listbox.setAttribute("aria-labelledby", label.id);
  }
  const status = el("span", { className: "trope-combobox__status" });
  status.setAttribute("role", "status");
  status.style.cssText = visuallyHidden;

  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  const inline = setup.mode === "inline";
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-controls", listbox.id);
  input.autocomplete ||= "off";

  const element = el("div", { className: "trope-combobox" });
  input.replaceWith(element);
  element.append(input, listbox, status);

  let options: Option[] = [];
  let active = -1;
  let request = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const isOpen = () => !listbox.hidden;

  function setActive(index: number) {
    active = index;
    const items = listbox.querySelectorAll<HTMLElement>("[role=option]:not([aria-disabled])");
    items.forEach((item, i) => item.setAttribute("aria-selected", String(i === index)));
    const current = items[index];
    if (current) {
      input.setAttribute("aria-activedescendant", current.id);
      current.scrollIntoView?.({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function open() {
    listbox.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function close() {
    if (inline) return setActive(options.length ? 0 : -1);
    listbox.hidden = true;
    input.setAttribute("aria-expanded", "false");
    setActive(-1);
  }

  function select(option: Option) {
    if (!inline) input.value = option.label;
    setup.onSelect(option);
    close();
  }

  function draw(found: Option[]) {
    options = found;
    active = -1;
    input.removeAttribute("aria-activedescendant");
    if (!found.length) {
      const empty = el("li", { id: `${id}-empty`, className: "trope-combobox__empty" }, labels.noResults);
      empty.setAttribute("role", "option");
      empty.setAttribute("aria-disabled", "true");
      listbox.replaceChildren(empty);
    } else {
      listbox.replaceChildren(
        ...found.map((option, i) => {
          const item = el("li", { id: `${id}-option-${i}`, className: "trope-combobox__option" }, option.label);
          if (option.hint) item.append(" ", el("span", { className: "trope-combobox__hint" }, option.hint));
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", "false");
          // Keep focus in the input while clicking.
          item.addEventListener("pointerdown", (event) => event.preventDefault());
          item.addEventListener("click", () => select(option));
          return item;
        }),
      );
    }
    status.textContent = found.length ? labels.results(found.length) : labels.noResults;
    if (inline && found.length) setActive(0);
  }

  async function search(query: string, then?: (found: Option[]) => void) {
    const mine = ++request;
    const found = await setup.source(query);
    if (mine !== request) return; // a newer search has started
    draw(found);
    then?.(found);
  }

  input.addEventListener("input", () => {
    setup.onText(input.value);
    clearTimeout(timer);
    timer = setTimeout(() => void search(input.value, () => open()), inline ? 0 : (setup.debounce ?? 150));
  });

  input.addEventListener("keydown", (event) => {
    const count = options.length;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (!isOpen()) {
          void search(input.value, (found) => {
            open();
            if (!event.altKey && found.length) setActive(0);
          });
        } else if (count) {
          setActive((active + 1) % count);
        }
        break;
      case "ArrowUp":
        event.preventDefault();
        if (!isOpen()) {
          void search(input.value, (found) => {
            open();
            if (found.length) setActive(found.length - 1);
          });
        } else if (count) {
          setActive(active <= 0 ? count - 1 : active - 1);
        }
        break;
      case "Enter": {
        const option = options[active];
        if (isOpen() && option) {
          event.preventDefault(); // pick the option; don't submit the form
          select(option);
        }
        break;
      }
      case "Escape":
        if (inline) break; // the container (a dialog) handles Escape
        if (isOpen()) {
          event.preventDefault();
          event.stopPropagation(); // don't also close a dialog the form sits in
          close();
        } else if (input.value) {
          event.preventDefault();
          input.value = "";
          setup.onText("");
        }
        break;
      case "Tab":
        close();
        break;
    }
  });

  input.addEventListener("blur", () => close());

  if (inline) {
    open();
    void search(input.value);
  }

  return {
    element,
    refresh: () => search(input.value),
    close,
    destroy() {
      clearTimeout(timer);
      request++;
      element.replaceWith(input);
    },
  };
}

/** A source over a fixed list: options whose label contains the text, case-insensitively. */
export function filterOptions(options: Option[]): (query: string) => Option[] {
  return (query) => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  };
}
