import { resolveConfig, type ListDetailConfig, type ResolvedConfig } from "./config";
import { distinctValues, loadItems, queryItems } from "../shared/query";

export type { Query } from "../shared/query";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface ListDetailState<Item> {
  status: LoadStatus;
  items: readonly Item[];
  query: { text: string; filters: Record<string, string> };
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
      visibleCache ??= queryItems(config, resolved, state.items, {
        ...state.query,
        sort: config.list.sort,
      });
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
