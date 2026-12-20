import { el } from "../shared/dom";

export interface TabSpec {
  /** Unique id, used in events and `selected`. */
  id: string;
  label: string;
  /** The panel's content. Text, nodes, or a function called the first time the tab opens. */
  content: string | Node | (() => string | Node);
}

export interface TabsConfig {
  /** Names the tablist for screen readers, e.g. "Project views". */
  label: string;
  /**
   * The tabs. Omit to build them from the element's own children: each child with a
   * `data-tab="Label"` attribute (or, failing that, a heading inside it) becomes a tab and its
   * panel, so the page reads as plain sections without JavaScript.
   */
  tabs?: TabSpec[];
  /** Id of the tab open at first. Default: the first. */
  selected?: string;
  /**
   * "auto" (default): moving with the arrow keys opens the tab. "manual": arrows move focus and
   * Enter or Space opens it. Use "manual" when opening a tab is slow.
   */
  activation?: "auto" | "manual";
  /** "horizontal" (default) uses ←/→; "vertical" uses ↑/↓. */
  orientation?: "horizontal" | "vertical";
}

export function defineTabs(config: TabsConfig): TabsConfig {
  return config;
}

export interface MountedTabs {
  select(id: string, focus?: boolean): void;
  selected(): string;
  unmount(): void;
}

let count = 0;

function slug(text: string): string {
  return text.trim().toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "") || "tab";
}

/** Turn the host's children into TabSpecs, keeping the original nodes so unmount can restore them. */
function fromChildren(host: HTMLElement): { tabs: TabSpec[]; sources: HTMLElement[] } {
  const sources = [...host.children].filter((c): c is HTMLElement => c instanceof HTMLElement && (c.hasAttribute("data-tab") || !!c.querySelector("h1,h2,h3,h4,h5,h6")));
  const seen = new Set<string>();
  const tabs = sources.map((source) => {
    const label = source.dataset.tab ?? source.querySelector("h1,h2,h3,h4,h5,h6")?.textContent?.trim() ?? "Tab";
    let id = source.id || slug(label);
    while (seen.has(id)) id += "-2";
    seen.add(id);
    return { id, label, content: source };
  });
  return { tabs, sources };
}

/**
 * The ARIA tabs pattern (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). One tab stop for the
 * whole tablist (roving tabindex); arrow keys move between tabs and wrap, Home/End jump to the
 * ends. Each tab controls a role="tabpanel" labelled by it; panels are focusable so keyboard users
 * can reach content without links in it. Unstyled except trope-tabs* classes.
 */
export function mountTabs(host: HTMLElement, config: TabsConfig, onChange?: (id: string) => void): MountedTabs {
  const id = `trope-tabs-${++count}`;
  const derived = config.tabs ? undefined : fromChildren(host);
  const specs = config.tabs ?? derived!.tabs;
  if (!specs.length) throw new Error("tropes/tabs: no tabs; give config.tabs or children with data-tab");
  const vertical = config.orientation === "vertical";
  const manual = config.activation === "manual";

  const tablist = el("div", { className: "trope-tabs__list" });
  tablist.setAttribute("role", "tablist");
  tablist.setAttribute("aria-label", config.label);
  if (vertical) tablist.setAttribute("aria-orientation", "vertical");

  const rendered = new Set<string>();
  const items = specs.map((spec) => {
    const tab = el("button", { type: "button", id: `${id}-tab-${spec.id}`, className: "trope-tabs__tab" }, spec.label);
    tab.setAttribute("role", "tab");
    tab.dataset.tab = spec.id;
    const panel = el("div", { id: `${id}-panel-${spec.id}`, className: "trope-tabs__panel", tabIndex: 0, hidden: true });
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    tab.setAttribute("aria-controls", panel.id);
    tablist.append(tab);
    return { spec, tab, panel };
  });
  // Text and nodes go into their panels now (so authored sections never sit loose on the
  // page); only functions wait until their tab first opens.
  for (const item of items) if (typeof item.spec.content !== "function") fill(item);

  function fill(item: (typeof items)[number]) {
    if (rendered.has(item.spec.id)) return;
    rendered.add(item.spec.id);
    const content = typeof item.spec.content === "function" ? item.spec.content() : item.spec.content;
    item.panel.append(content);
  }

  let current = "";
  function select(tabId: string, focus = false) {
    const target = items.find((i) => i.spec.id === tabId) ?? items[0]!;
    for (const item of items) {
      const on = item === target;
      item.tab.setAttribute("aria-selected", String(on));
      item.tab.tabIndex = on ? 0 : -1;
      item.panel.hidden = !on;
    }
    fill(target);
    if (focus) target.tab.focus();
    if (target.spec.id !== current) {
      const first = current === "";
      current = target.spec.id;
      if (!first) onChange?.(current);
    }
  }

  tablist.addEventListener("click", (event) => {
    const tab = (event.target as Element).closest<HTMLElement>("[role=tab]");
    if (tab?.dataset.tab) select(tab.dataset.tab, true);
  });

  tablist.addEventListener("keydown", (event) => {
    const index = items.findIndex((i) => i.tab === document.activeElement);
    if (index < 0) return;
    const next = vertical ? "ArrowDown" : "ArrowRight";
    const prev = vertical ? "ArrowUp" : "ArrowLeft";
    let to: number | undefined;
    if (event.key === next) to = (index + 1) % items.length;
    else if (event.key === prev) to = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") to = 0;
    else if (event.key === "End") to = items.length - 1;
    else if (manual && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      select(items[index]!.spec.id, true);
      return;
    }
    if (to === undefined) return;
    event.preventDefault();
    const target = items[to]!;
    if (manual) {
      for (const item of items) item.tab.tabIndex = item === target ? 0 : -1;
      target.tab.focus();
    } else {
      select(target.spec.id, true);
    }
  });

  const root = el("div", { className: "trope-tabs" }, tablist, ...items.map((i) => i.panel));
  if (vertical) root.dataset.orientation = "vertical";
  host.append(root);
  select(config.selected ?? items[0]!.spec.id);

  return {
    select,
    selected: () => current,
    unmount() {
      // Hand authored sections back so the page reads as plain content again.
      if (derived) host.append(...derived.sources);
      root.remove();
    },
  };
}
