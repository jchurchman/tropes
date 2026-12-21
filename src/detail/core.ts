import type { SubmitResult, Values } from "../form/config";
import { resolveDetail, type DetailConfig, type ResolvedDetail } from "./config";

export interface DetailState<Item> {
  /** "loading" until the app sets the item, "missing" when it set null. */
  status: "loading" | "ready" | "missing";
  item?: Item;
  /** A message from the app, e.g. that loading failed. */
  error?: string;
  /** The item is being edited. */
  editing: boolean;
  /** A short message about the last action, e.g. "Saved.", for a status region. */
  notice?: string;
}

export interface DetailController<Item> {
  readonly resolved: ResolvedDetail<Item>;
  readonly config: DetailConfig<Item>;
  getState(): DetailState<Item>;
  /** The app's item: undefined while loading, null if there's no such item. An open edit form stays. */
  setItem(item: Item | null | undefined): void;
  setError(message: string | undefined): void;
  /** Start editing (needs config.edit). */
  edit(): void;
  stopEditing(): void;
  /** Save the edit form's values through config.edit.onSave. Errors it returns go back to the form. */
  save(values: Values): Promise<SubmitResult | void>;
  subscribe(listener: (state: DetailState<Item>) => void): () => void;
}

export function createDetailController<Item>(config: DetailConfig<Item>): DetailController<Item> {
  const resolved = resolveDetail(config);
  const listeners = new Set<(state: DetailState<Item>) => void>();
  let state: DetailState<Item> = { status: "loading", editing: false };
  // The item the form was opened on, kept up to date, in case the app sets null while it's open.
  let editingItem: Item | undefined;

  function update(patch: Partial<DetailState<Item>>) {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  }

  return {
    resolved,
    config,
    getState: () => state,

    setItem(item) {
      if (item === undefined) update({ status: "loading", item: undefined });
      else if (item === null) update({ status: "missing", item: undefined });
      else {
        editingItem = item;
        update({ status: "ready", item });
      }
    },
    setError: (error) => update({ error }),

    edit() {
      if (!config.edit || !state.item) return;
      editingItem = state.item;
      update({ editing: true, notice: undefined });
    },

    stopEditing() {
      if (state.editing) update({ editing: false });
    },

    async save(values) {
      const item = state.item ?? editingItem;
      if (!item || !config.edit) return;
      const result = await config.edit.onSave(item, values);
      if (result && ("error" in result || "fieldErrors" in result) && (result.error || result.fieldErrors)) {
        return result as SubmitResult;
      }
      const updated = result && "item" in result ? result.item : undefined;
      update({
        editing: false,
        notice: resolved.labels.saved,
        ...(updated === undefined ? {} : { status: "ready" as const, item: updated }),
      });
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
