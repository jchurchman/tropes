import { el } from "../shared/dom";

export interface ListItem {
  value: string;
  label: string;
  /** Extra text shown after the label, e.g. a group or a shortcut. */
  hint?: string;
}

const visuallyHidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

let count = 0;

/**
 * The palette's search box and results, as an ARIA combobox whose listbox is always shown
 * (https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Focus stays in the input; the highlighted
 * result is announced through aria-activedescendant. The best match is highlighted, so Enter picks it
 * at once; ↓/↑ move (wrapping). The number of matches is announced. Escape is left to the dialog.
 */
export function attachCombobox(setup: {
  /** A labelled text input. */
  input: HTMLInputElement;
  source: (query: string) => ListItem[];
  onSelect: (item: ListItem) => void;
  labels: { noResults: string; results: (n: number) => string };
}): { /** Search again for the input's current text. */ refresh(): void } {
  const { input, labels } = setup;
  const id = `trope-combobox-${++count}`;
  const listbox = el("ul", { id: `${id}-listbox`, className: "trope-combobox__listbox" });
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
  input.setAttribute("aria-expanded", "true");
  input.setAttribute("aria-controls", listbox.id);
  input.autocomplete = "off";

  const element = el("div", { className: "trope-combobox" });
  input.replaceWith(element);
  element.append(input, listbox, status);

  let items: ListItem[] = [];
  let active = -1;

  function setActive(index: number) {
    active = index;
    const options = listbox.querySelectorAll<HTMLElement>("[role=option]:not([aria-disabled])");
    options.forEach((option, i) => option.setAttribute("aria-selected", String(i === index)));
    const current = options[index];
    if (current) {
      input.setAttribute("aria-activedescendant", current.id);
      current.scrollIntoView?.({ block: "nearest" });
    } else {
      input.removeAttribute("aria-activedescendant");
    }
  }

  function refresh() {
    items = setup.source(input.value);
    if (items.length) {
      listbox.replaceChildren(
        ...items.map((item, i) => {
          const option = el("li", { id: `${id}-option-${i}`, className: "trope-combobox__option" }, item.label);
          if (item.hint) option.append(" ", el("span", { className: "trope-combobox__hint" }, item.hint));
          option.setAttribute("role", "option");
          // Keep focus in the input while clicking.
          option.addEventListener("pointerdown", (event) => event.preventDefault());
          option.addEventListener("click", () => setup.onSelect(item));
          return option;
        }),
      );
    } else {
      const empty = el("li", { id: `${id}-empty`, className: "trope-combobox__empty" }, labels.noResults);
      empty.setAttribute("role", "option");
      empty.setAttribute("aria-disabled", "true");
      listbox.replaceChildren(empty);
    }
    status.textContent = items.length ? labels.results(items.length) : labels.noResults;
    setActive(items.length ? 0 : -1);
  }

  input.addEventListener("input", refresh);
  input.addEventListener("keydown", (event) => {
    const total = items.length;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (total) setActive((active + (event.key === "ArrowDown" ? 1 : total - 1)) % total);
    } else if (event.key === "Enter") {
      const item = items[active];
      if (!item) return;
      event.preventDefault();
      setup.onSelect(item);
    }
  });

  refresh();
  return { refresh };
}
