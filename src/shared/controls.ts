import type { CollectionConfig, ResolvedCollection } from "./collection";
import { el } from "./dom";

export interface ControlsOptions<Item> {
  /** Unique prefix for element ids. */
  id: string;
  /** Class prefix, e.g. "trope-ld" gives trope-ld__controls and trope-ld__control. */
  block: string;
  config: CollectionConfig<Item>;
  resolved: ResolvedCollection<Item>;
  labels: { search: string; allOption: string };
  currentFilters: () => Record<string, string>;
  options: (key: string) => string[];
  onText: (text: string) => void;
  onFilter: (key: string, value: string) => void;
}

export interface Controls {
  /** The search box and filter dropdowns, or null when the config has neither. */
  element: HTMLElement | null;
  /** Refill the filter dropdowns from the loaded items. */
  syncOptions(): void;
}

/** A labelled search box and one labelled <select> per filter field, inside role="search". */
export function renderControls<Item>(o: ControlsOptions<Item>): Controls {
  const controls = el("div", { className: `${o.block}__controls` });
  controls.setAttribute("role", "search");
  const control = (...children: Node[]) => el("div", { className: `${o.block}__control` }, ...children);

  if (o.config.search?.length) {
    const input = el("input", { type: "search", id: `${o.id}-search`, name: "q" });
    input.addEventListener("input", () => o.onText(input.value));
    controls.append(control(el("label", { htmlFor: input.id }, o.labels.search), input));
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
    syncOptions() {
      const filters = o.currentFilters();
      for (const [key, select] of selects) {
        const current = filters[key] ?? "";
        select.replaceChildren(
          el("option", { value: "" }, o.labels.allOption),
          ...o.options(key).map((value) => el("option", { value, selected: value === current }, value)),
        );
      }
    },
  };
}
