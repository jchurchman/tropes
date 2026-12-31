import { createItemSource, distinctValues, ITEMS_WITH_SOURCE, type Sort } from "../shared/query";
import { createHeldQuery, readQuery, sameQuery, type FullQuery, type FullTableQuery, type TableQuery } from "../shared/held-query";
import { resolveTable, type ResolvedTable, type TableConfig } from "./config";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface TableState<Item> {
  status: LoadStatus;
  /** A message from the app about loading, shown along with whatever items there are. */
  error?: string;
  items: readonly Item[];
  text: string;
  filters: Record<string, string>;
  sort: Sort | undefined;
  /** 1-based. */
  page: number;
}

export interface TableController<Item> {
  readonly resolved: ResolvedTable<Item>;
  getState(): TableState<Item>;
  /** All rows after search, filters and sort. */
  rows(): Item[];
  /** The rows on the current page. */
  pageRows(): Item[];
  pageCount(): number;
  options(key: string): string[];
  idOf(item: Item): string;
  /** Ask the config's `items`. The element does this when the app hasn't set its `items` property. */
  load(): Promise<void>;
  /** Show the app's items, keeping search, filters, sort and page. Undefined means loading. */
  setItems(items: readonly Item[] | undefined): void;
  setError(message: string | undefined): void;
  /** The app says what to show: see `onQuery`. Undefined is the starting view. */
  setQuery(query: TableQuery | undefined): void;
  /** The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet. */
  asked(): FullQuery;
  setText(text: string): void;
  setFilter(key: string, value: string): void;
  /** Sort by a column: ascending first, then flips direction on each call. */
  toggleSort(key: string): void;
  setPage(page: number): void;
  subscribe(listener: (state: TableState<Item>) => void): () => void;
}

export function createTableController<Item>(config: TableConfig<Item, string>): TableController<Item> {
  const resolved = resolveTable(config);
  const idField = resolved.field(config.id);
  const listeners = new Set<(state: TableState<Item>) => void>();
  const source = createItemSource(config, resolved);
  let unfiltered: readonly Item[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  let state: TableState<Item> = {
    status: "idle",
    items: [],
    text: "",
    filters: {},
    sort: config.sort,
    page: 1,
  };
  let rowsCache: Item[] | undefined;

  function update(patch: Partial<TableState<Item>>) {
    state = { ...state, ...patch };
    if (patch.items || "text" in patch || patch.filters || "sort" in patch) rowsCache = undefined;
    for (const listener of listeners) listener(state);
  }

  const held = createHeldQuery<FullTableQuery>({
    start: { text: "", filters: {}, sort: config.sort, page: 1 },
    read: (query) => {
      const page = Math.round(Number(query.page));
      return { sort: config.sort, ...readQuery(query, resolved, config.filters), page: page > 1 && page < Infinity ? page : 1 };
    },
    onQuery: config.onQuery,
    apply(next) {
      const { text, status } = state;
      const samePages = sameQuery({ ...state, page: 1 }, { ...next, page: 1 });
      state = { ...state, ...next };
      rowsCache = undefined;
      update(status === "ready" && !source.source ? { page: Math.min(next.page, pageCount()) } : {});
      if (!samePages && status !== "idle") refetch(text === next.text ? 0 : 250);
    },
  });

  const query = () => ({ text: state.text, filters: state.filters, sort: state.sort });
  const rows = () => (rowsCache ??= source.apply(state.items, query()));

  async function fetchNow() {
    const q = query();
    const items = await source.fetch(q);
    if (!items) return;
    if (!q.text && !Object.values(q.filters).some(Boolean)) unfiltered = items;
    show(items);
  }

  /** Put items on screen, moving to the last page if there are now fewer. */
  function show(items: readonly Item[]) {
    state = { ...state, status: "ready", items };
    rowsCache = undefined;
    update({ page: Math.min(state.page, pageCount()) });
  }

  /** With filtering "source", a changed query is a new request (typing waits a moment first). */
  function refetch(wait: number) {
    if (!source.source) return;
    clearTimeout(timer);
    timer = setTimeout(() => void fetchNow().catch(() => update({ status: "error" })), wait);
  }
  const pageCount = () =>
    config.pageSize ? Math.max(1, Math.ceil(rows().length / config.pageSize)) : 1;

  async function load() {
    update({ status: "loading" });
    if (config.items === undefined) return; // the app will set them
    try {
      await fetchNow();
    } catch {
      update({ status: "error" });
    }
  }

  return {
    resolved,
    getState: () => state,
    rows,
    pageCount,
    idOf: (item) => String(idField.read(item)),

    pageRows() {
      if (!config.pageSize) return rows();
      const start = (state.page - 1) * config.pageSize;
      return rows().slice(start, start + config.pageSize);
    },

    options: (key) => distinctValues(resolved.field(key), source.source ? unfiltered : state.items),

    load,

    setItems(items) {
      if (items && source.source) throw new Error(ITEMS_WITH_SOURCE("table"));
      source.cancel();
      if (items) show(items);
      else if (config.items !== undefined) void load();
      else update({ status: "loading", items: [] });
    },
    setError: (error) => update({ error }),

    setQuery: held.set,
    asked: held.asked,

    // Narrowing or reordering the rows sends you back to page 1.
    setText: (text) => held.change({ text, page: 1 }),
    setFilter(key, value) {
      resolved.field(key);
      held.change({ filters: { ...held.asked().filters, [key]: value }, page: 1 });
    },
    toggleSort(key) {
      if (!resolved.sortable.has(key)) return;
      const { sort } = held.asked();
      const direction = sort?.key === key && (sort.direction ?? "asc") === "asc" ? "desc" : "asc";
      held.change({ sort: { key, direction }, page: 1 });
    },
    setPage(page) {
      held.change({ page: Math.min(Math.max(1, Math.round(page)), pageCount()) });
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
