import type { SubmitResult, Values } from "../form/config";
import { createDiscard } from "./discard";
import { resolveDetail, type DetailConfig, type ResolvedDetail } from "./config";

export interface DetailState<Item> {
  /** "loading" until the app sets the item, "missing" when it set null. */
  status: "loading" | "ready" | "missing";
  item?: Item;
  /** A message from the app, e.g. that loading failed. */
  error?: string;
  /** The item is being edited. */
  editing: boolean;
  /** The edit form has changes. False while onSave runs, so the app can navigate there; true again if it fails. */
  unsaved: boolean;
  /** A short message about the last action, e.g. "Saved.", for a status region. */
  notice?: string;
}

export interface DetailController<Item> {
  readonly resolved: ResolvedDetail<Item>;
  readonly config: DetailConfig<Item, string>;
  getState(): DetailState<Item>;
  /** The app's item: undefined while loading, null if there's no such item. An open edit form stays, unless it was for another item. */
  setItem(item: Item | null | undefined): void;
  setError(message: string | undefined): void;
  /** Start editing (needs config.edit). */
  edit(): void;
  /** The edit form's Cancel: ends editing, after config.edit.confirmDiscard agrees if there are changes. */
  cancelEditing(): Promise<void>;
  /** End editing now, dropping any changes. */
  stopEditing(): void;
  /** A renderer says when its edit form's `unsaved` changes. */
  setUnsaved(unsaved: boolean): void;
  /** Save the edit form's values through config.edit.onSave. Errors it returns go back to the form. */
  save(values: Values): Promise<SubmitResult | void>;
  subscribe(listener: (state: DetailState<Item>) => void): () => void;
}

export function createDetailController<Item>(config: DetailConfig<Item, string>): DetailController<Item> {
  const resolved = resolveDetail(config);
  const listeners = new Set<(state: DetailState<Item>) => void>();
  let state: DetailState<Item> = { status: "loading", editing: false, unsaved: false };
  // The item the form was opened on, kept up to date, in case the app sets null while it's open.
  let editingItem: Item | undefined;

  const idOf = (item: Item) => String(resolved.fields.get(resolved.id)!.read(item));

  function update(patch: Partial<DetailState<Item>>) {
    state = { ...state, ...patch };
    if (!state.editing) state.unsaved = false;
    for (const listener of listeners) listener(state);
  }

  const stopEditing = () => {
    if (state.editing) update({ editing: false });
  };
  const discard = createDiscard({ isEditing: () => state.editing, stop: stopEditing });

  return {
    resolved,
    config,
    getState: () => state,

    setItem(item) {
      if (item === undefined) update({ status: "loading", item: undefined });
      else if (item === null) update({ status: "missing", item: undefined });
      else {
        const other = editingItem !== undefined && idOf(item) !== idOf(editingItem);
        editingItem = item;
        update({ status: "ready", item, ...(other ? { editing: false } : {}) });
      }
    },
    setError: (error) => update({ error }),

    edit() {
      if (!config.edit || !state.item) return;
      editingItem = state.item;
      discard.started();
      update({ editing: true, unsaved: false, notice: undefined });
    },

    cancelEditing() {
      const item = state.item ?? editingItem;
      const ask = config.edit?.confirmDiscard;
      return discard.cancel(state.unsaved && ask && item ? () => ask(item) : undefined);
    },

    stopEditing,

    setUnsaved(unsaved) {
      if (state.editing && unsaved !== state.unsaved) update({ unsaved });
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
