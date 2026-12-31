import { resolveConfig, type ListDetailConfig, type ResolvedConfig } from "./config";
import { createDiscard } from "../detail/discard";
import type { SubmitResult } from "../form/config";
import { createHeldQuery, readQuery, type FullQuery } from "../shared/held-query";
import { createItemSource, distinctValues, ITEMS_WITH_SOURCE, type Query } from "../shared/query";

export type { Query } from "../shared/query";

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface ListDetailState<Item> {
  status: LoadStatus;
  /** A message from the app about loading, shown along with whatever items there are. */
  error?: string;
  /** The app's items, or what the config's `items` last returned. */
  items: readonly Item[];
  query: { text: string; filters: Record<string, string> };
  /** The open item, or null for the list. Undefined until the app says; the list shows meanwhile. */
  openId: string | null | undefined;
  /** The open item is being edited. */
  editing: boolean;
  /** The edit form has changes. False while onSave runs, so the app can navigate there; true again if it fails. */
  unsaved: boolean;
  /** A short message about the last action, e.g. "Saved.", for a status region. */
  notice?: string;
}

export interface ListDetailController<Item> {
  readonly resolved: ResolvedConfig<Item>;
  getState(): ListDetailState<Item>;
  /** Items after search, filters and sort. */
  visible(): Item[];
  /** The open item, or undefined if none is open or the id matches nothing. */
  openItem(): Item | undefined;
  /** Distinct values of a field, for filter dropdowns. With filtering "source", from the unfiltered list. */
  options(key: string): string[];
  idOf(item: Item): string;
  /** Ask the config's `items`. The element does this when the app hasn't set its `items` property. */
  load(): Promise<void>;
  /** Show the app's items, keeping search, filters, the open item and an edit form. Undefined means loading. */
  setItems(items: readonly Item[] | undefined): void;
  setError(message: string | undefined): void;
  /** The app says which search and filters to show: see `onQuery`. Undefined is the whole list. */
  setQuery(query: Query | undefined): void;
  /** The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet. */
  asked(): FullQuery;
  setText(text: string): void;
  setFilter(key: string, value: string): void;
  /** Show an item, or the list for null. The app calls this (through `openId`) when its URL changes. */
  setOpenId(id: string | null | undefined): void;
  /** Start editing the open item (needs config.edit). */
  edit(): void;
  /** The edit form's Cancel: ends editing, after config.edit.confirmDiscard agrees if there are changes. */
  cancelEditing(): Promise<void>;
  /** End editing now, dropping any changes. */
  stopEditing(): void;
  /** A renderer says when its edit form's `unsaved` changes. */
  setUnsaved(unsaved: boolean): void;
  /**
   * Save the edit form's values through config.edit.onSave. Errors it returns are handed back for
   * the form to show; otherwise editing ends and the list updates.
   */
  save(values: Record<string, unknown>): Promise<SubmitResult | void>;
  subscribe(listener: (state: ListDetailState<Item>) => void): () => void;
}

/** How long to wait after typing before asking a "source" items function again. */
const SEARCH_DELAY = 250;

export function createListDetailController<Item>(
  config: ListDetailConfig<Item, string>,
): ListDetailController<Item> {
  const resolved = resolveConfig(config);
  const idField = resolved.field(config.id);
  const source = createItemSource(config, resolved);
  const listeners = new Set<(state: ListDetailState<Item>) => void>();

  let state: ListDetailState<Item> = {
    status: "idle",
    items: [],
    query: { text: "", filters: {} },
    openId: undefined,
    editing: false,
    unsaved: false,
  };
  let visibleCache: Item[] | undefined;
  // With filtering "source", filter dropdowns offer the values from the unfiltered list.
  let unfiltered: readonly Item[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The app's items are in use, so there's nothing to ask for after a save.
  let given = false;
  // The newest version seen of the item being edited, in case it leaves the list meanwhile.
  let editingItem: Item | undefined;
  // An item whose id changed when it was saved, shown under its old id until the app navigates.
  let renamed: { from: string; item: Item } | undefined;

  function update(patch: Partial<ListDetailState<Item>>) {
    state = { ...state, ...patch };
    if (!state.editing) state.unsaved = false;
    if (patch.items || patch.query) visibleCache = undefined;
    for (const listener of listeners) listener(state);
  }

  const stopEditing = () => {
    if (state.editing) update({ editing: false });
  };
  const discard = createDiscard({ isEditing: () => state.editing, stop: stopEditing });

  const idOf = (item: Item) => String(idField.read(item));
  function openItem(): Item | undefined {
    const { openId } = state;
    if (openId == null) return undefined;
    const isOpen = (item: Item) => idOf(item) === openId;
    return state.items.find(isOpen) ?? unfiltered.find(isOpen) ?? (renamed?.from === openId ? renamed.item : undefined);
  }
  const currentQuery = () => ({ ...state.query, sort: config.list.sort });

  async function fetchNow() {
    const query = currentQuery();
    const items = await source.fetch(query);
    if (!items) return; // a newer request is on its way
    if (!query.text && !Object.values(query.filters).some(Boolean)) unfiltered = items;
    update({ status: "ready", items });
  }

  async function load() {
    update({ status: "loading" });
    if (config.items === undefined) return; // the app will set them
    try {
      await fetchNow();
    } catch {
      update({ status: "error" });
    }
  }

  function queryChanged(query: ListDetailState<Item>["query"], wait: number) {
    const idle = state.status === "idle";
    update({ query });
    if (!source.source || idle) return;
    clearTimeout(timer);
    timer = setTimeout(() => void fetchNow().catch(() => update({ status: "error" })), wait);
  }

  const held = createHeldQuery<FullQuery>({
    start: state.query,
    read: (query) => {
      const { text, filters } = readQuery(query, resolved, config.filters);
      return { text, filters };
    },
    onQuery: config.onQuery,
    apply: (query) => queryChanged(query, query.text === state.query.text ? 0 : SEARCH_DELAY),
  });

  return {
    resolved,
    getState: () => state,
    idOf,

    visible() {
      visibleCache ??= source.apply(state.items, currentQuery());
      return visibleCache;
    },

    openItem,

    options(key) {
      return distinctValues(resolved.field(key), source.source ? unfiltered : state.items);
    },

    load,

    setItems(items) {
      if (items && source.source) throw new Error(ITEMS_WITH_SOURCE("list-detail"));
      source.cancel();
      given = items !== undefined;
      if (items) {
        update({ status: "ready", items });
        editingItem = openItem() ?? editingItem;
      } else if (config.items !== undefined) void load();
      else update({ status: "loading", items: [] });
    },
    setError: (error) => update({ error }),

    setQuery: held.set,
    asked: held.asked,
    setText: (text) => held.change({ text }),

    setFilter(key, value) {
      resolved.field(key);
      held.change({ filters: { ...held.asked().filters, [key]: value } });
    },

    setOpenId(openId) {
      if (openId === state.openId) return;
      const sameItem = renamed !== undefined && renamed.from === state.openId && idOf(renamed.item) === openId;
      renamed = undefined;
      update({ openId, editing: false, notice: sameItem ? state.notice : undefined });
    },

    edit() {
      const item = openItem();
      if (!config.edit || !item) return;
      editingItem = item;
      discard.started();
      update({ editing: true, unsaved: false, notice: undefined });
    },

    cancelEditing() {
      const item = openItem() ?? editingItem;
      const ask = config.edit?.confirmDiscard;
      return discard.cancel(state.unsaved && ask && item ? () => ask(item) : undefined);
    },

    stopEditing,

    setUnsaved(unsaved) {
      if (state.editing && unsaved !== state.unsaved) update({ unsaved });
    },

    async save(values) {
      const item = openItem() ?? editingItem;
      if (!item || !config.edit) return;
      const result = await config.edit.onSave(item, values);
      if (result && ("error" in result || "fieldErrors" in result) && (result.error || result.fieldErrors)) {
        return result as SubmitResult;
      }
      const updated = result && "item" in result ? result.item : undefined;
      if (updated !== undefined) {
        const id = idOf(item);
        const swap = (list: readonly Item[]) => list.map((i) => (idOf(i) === id ? updated : i));
        unfiltered = swap(unfiltered);
        const newId = idOf(updated);
        const moved = newId !== id && state.openId === id;
        if (moved) renamed = { from: id, item: updated };
        update({ items: swap(state.items), editing: false, notice: resolved.labels.saved });
        if (moved) config.onNavigate?.(config.itemHref(newId));
      } else {
        update({ editing: false, notice: resolved.labels.saved });
        if (!given && config.items !== undefined) await fetchNow().catch(() => update({ status: "error" }));
      }
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
