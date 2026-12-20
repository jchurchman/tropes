import {
  resolveConfig,
  type ListDetailConfig,
  type ResolvedConfig,
  type ResolvedField,
} from "./config";

export interface Query {
  text?: string;
  /** field key → required value. Empty strings are ignored. */
  filters?: Record<string, string>;
}

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface ListDetailState<Item> {
  status: LoadStatus;
  items: readonly Item[];
  query: Required<Query>;
  selectedId: string | null;
}

export interface ListDetailController<Item> {
  readonly resolved: ResolvedConfig<Item>;
  getState(): ListDetailState<Item>;
  /** Items after search, filters and sort. */
  visible(): Item[];
  /** The open item, or undefined if none is open or the id matches nothing. */
  selected(): Item | undefined;
  /** Distinct values of a field across all items, for filter dropdowns. */
  options(key: string): string[];
  idOf(item: Item): string;
  load(): Promise<void>;
  setText(text: string): void;
  setFilter(key: string, value: string): void;
  select(id: string | null): void;
  subscribe(listener: (state: ListDetailState<Item>) => void): () => void;
}

/** A field's value as a list of strings, for searching and filtering. */
function asStrings(value: unknown): string[] {
  if (value === undefined || value === null || value === "") return [];
  if (Array.isArray(value)) return value.flatMap(asStrings);
  if (value instanceof Date) return [value.toISOString()];
  return [String(value)];
}

function compare(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === undefined || a === null) return 1;
  if (b === undefined || b === null) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const da = a instanceof Date ? a.getTime() : NaN;
  const db = b instanceof Date ? b.getTime() : NaN;
  if (!Number.isNaN(da) && !Number.isNaN(db)) return da - db;
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: "base" });
}

/**
 * Search, filter and sort. Shared by the UI and the agent tools so a person and an agent asking
 * the same question get the same answer.
 */
export function queryItems<Item>(
  resolved: ResolvedConfig<Item>,
  items: readonly Item[],
  query: Query,
): Item[] {
  const { list } = resolved.config;
  const text = query.text?.trim().toLowerCase() ?? "";
  const searchFields = (list.search ?? []).map(resolved.field);
  const filters = Object.entries(query.filters ?? {})
    .filter(([, value]) => value !== "")
    .map(([key, value]) => [resolved.field(key), value] as const);

  const matches = items.filter((item) => {
    if (text && !searchFields.some((f) => asStrings(f.read(item)).some((s) => s.toLowerCase().includes(text)))) {
      return false;
    }
    return filters.every(([f, value]) => asStrings(f.read(item)).includes(value));
  });

  if (list.sort) {
    const by = resolved.field(list.sort.key);
    const sign = list.sort.direction === "desc" ? -1 : 1;
    matches.sort((a, b) => sign * compare(by.read(a), by.read(b)));
  }
  return matches;
}

export function distinctValues<Item>(field: ResolvedField<Item>, items: readonly Item[]): string[] {
  const values = new Set(items.flatMap((item) => asStrings(field.read(item))));
  return [...values].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export async function loadItems<Item>(config: ListDetailConfig<Item>): Promise<readonly Item[]> {
  return typeof config.items === "function" ? await config.items() : config.items;
}

export function createListDetailController<Item>(
  config: ListDetailConfig<Item>,
): ListDetailController<Item> {
  const resolved = resolveConfig(config);
  const idField = resolved.field(config.id);
  const listeners = new Set<(state: ListDetailState<Item>) => void>();

  let state: ListDetailState<Item> = {
    status: "idle",
    items: [],
    query: { text: "", filters: {} },
    selectedId: null,
  };
  let visibleCache: Item[] | undefined;

  function update(patch: Partial<ListDetailState<Item>>) {
    state = { ...state, ...patch };
    if (patch.items || patch.query) visibleCache = undefined;
    for (const listener of listeners) listener(state);
  }

  const idOf = (item: Item) => String(idField.read(item));

  return {
    resolved,
    getState: () => state,
    idOf,

    visible() {
      visibleCache ??= queryItems(resolved, state.items, state.query);
      return visibleCache;
    },

    selected() {
      if (state.selectedId === null) return undefined;
      return state.items.find((item) => idOf(item) === state.selectedId);
    },

    options(key) {
      return distinctValues(resolved.field(key), state.items);
    },

    async load() {
      update({ status: "loading" });
      try {
        update({ status: "ready", items: await loadItems(config) });
      } catch {
        update({ status: "error" });
      }
    },

    setText(text) {
      update({ query: { ...state.query, text } });
    },

    setFilter(key, value) {
      resolved.field(key);
      update({ query: { ...state.query, filters: { ...state.query.filters, [key]: value } } });
    },

    select(id) {
      if (id !== state.selectedId) update({ selectedId: id });
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
