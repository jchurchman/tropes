import type { CollectionConfig, ResolvedCollection } from "./collection";
import { el } from "./dom";
import { optionLabel } from "./options";

export interface ControlsOptions<Item> {
  /** Unique prefix for element ids. */
  id: string;
  /** Class prefix, e.g. "trope-ld" gives trope-ld__controls and trope-ld__control. */
  block: string;
  config: CollectionConfig<Item, string>;
  resolved: ResolvedCollection<Item>;
  labels: { search: string; allOption: string };
  /** What was last asked for, which can be ahead of what's shown. */
  current: () => { text: string; filters: Record<string, string> };
  options: (key: string) => string[];
  onText: (text: string) => void;
  onFilter: (key: string, value: string) => void;
}

export interface Controls {
  /** The search box and filter dropdowns, or null when the config has neither. */
  element: HTMLElement | null;
  /** Bring the search box and dropdowns up to date with the query, and the dropdowns' choices with the items. */
  sync(): void;
}

/** A labelled search box and one labelled <select> per filter field, inside role="search". */
export function renderControls<Item>(o: ControlsOptions<Item>): Controls {
  const controls = el("div", { className: `${o.block}__controls` });
  controls.setAttribute("role", "search");
  const control = (...children: Node[]) => el("div", { className: `${o.block}__control` }, ...children);

  let input: HTMLInputElement | undefined;
  if (o.config.search?.length) {
    const search = el("input", { type: "search", id: `${o.id}-search`, name: "q" });
    search.addEventListener("input", () => o.onText(search.value));
    controls.append(control(el("label", { htmlFor: search.id }, o.labels.search), search));
    input = search;
  }

  const selects = new Map<string, HTMLSelectElement>();
  for (const key of o.config.filters ?? []) {
    const select = el("select", { id: `${o.id}-filter-${key}`, name: key });
    select.addEventListener("change", () => o.onFilter(key, select.value));
    selects.set(key, select);
    controls.append(control(el("label", { htmlFor: select.id }, o.resolved.field(key).label), select));
  }

  return {
    element: controls.childElementCount ? controls : null,
    sync() {
      const { text, filters } = o.current();
      if (input && input.value !== text) input.value = text;
      for (const [key, select] of selects) {
        const current = filters[key] ?? "";
        const values = o.options(key);
        const { options } = o.resolved.field(key);
        // Keep a chosen value that no item has any more, so the filter in force stays visible.
        if (current && !values.includes(current)) {
          values.push(current);
          if (!options) values.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        }
        // Unchanged choices stay as they are: replacing them would disturb an open dropdown.
        const shown = [...select.options].slice(1).map((option) => option.value);
        if (!select.options.length || shown.join("\n") !== values.join("\n")) {
          select.replaceChildren(
            el("option", { value: "" }, o.labels.allOption),
            ...values.map((value) => el("option", { value }, optionLabel(options, value))),
          );
        }
        if (select.value !== current) select.value = current;
      }
    },
  };
}
