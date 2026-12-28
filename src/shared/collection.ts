import { normalizeOptions, type Option } from "./options";
import type { Query } from "./query";

export type FieldType =
  | "text"
  | "longtext"
  | "number"
  | "date"
  | "url"
  | "image"
  | "tags"
  | "boolean";

/** Which computed fields go without being listed: none, unless the item's own properties aren't known. */
export type AnyComputed<Item> = string extends keyof Item ? string : never;

/** A property of the item, or one of the computed fields listed in `Computed`. */
export type FieldKey<Item, Computed extends string = AnyComputed<Item>> = (keyof Item & string) | Computed;

export interface FieldDef<Item, Computed extends string = AnyComputed<Item>> {
  /**
   * Property name on the item, or a unique name for a field that `value` computes. List computed
   * names as the second type argument: `CollectionConfig<Batch, "age">`.
   */
  key: FieldKey<Item, Computed>;
  label?: string;
  /** How to display and describe the value. Default "text". */
  type?: FieldType;
  /**
   * The values this field can hold, with the label to show for each, in order. The label is what
   * people see and can search for; the order is used for sorting, filters and the edit form; agents
   * get the stored values. A plain string is its own label. Values that aren't listed still show.
   */
  options?: readonly (Option | string)[];
  /** Compute the value instead of reading item[key]. */
  value?: (item: Item) => unknown;
  /** Explains the field to agents (goes into tool and JSON schemas). */
  description?: string;
  /**
   * Draw the value yourself instead of by `type` (which still describes it to agents). Return
   * a node or text; it's inserted as-is, so only return HTML you trust.
   */
  render?: (value: unknown, item: Item) => Node | string;
}

/**
 * A described set of items. The base every data trope (list-detail, table) builds on, and what
 * the agent tools read.
 */
export interface CollectionConfig<Item = Record<string, unknown>, Computed extends string = AnyComputed<Item>> {
  /** What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s". */
  name: { singular: string; plural?: string };
  /** One or two sentences telling agents what this collection is. */
  description?: string;
  /**
   * The items, if they never change, or a function that returns them for a query ({ text, filters,
   * sort }). Leave this out when your app holds the data, and set the element's `items` property
   * instead. Agent tools need it here. See `filtering` for who applies the query.
   */
  items?: readonly Item[] | ((query: Query) => readonly Item[] | Promise<readonly Item[]>);
  /**
   * Who searches, filters and sorts. "local" (default): tropes does, in the browser, on whatever
   * `items` returns. "source": your `items` function already did, so tropes shows its results as
   * they are and asks again whenever the query changes.
   */
  filtering?: "local" | "source";
  /** Key of the field holding each item's unique, URL-safe id. */
  id: NoInfer<FieldKey<Item, Computed>>;
  fields: FieldDef<Item, Computed>[];
  /** Fields the search box looks in. Omit for no search box. */
  search?: NoInfer<FieldKey<Item, Computed>>[];
  /** Fields offered as dropdown filters. */
  filters?: NoInfer<FieldKey<Item, Computed>>[];
}

export interface ResolvedField<Item> {
  key: string;
  label: string;
  type: FieldType;
  description?: string;
  options?: Option[];
  read: (item: Item) => unknown;
  render?: (value: unknown, item: Item) => Node | string;
}

export interface ResolvedCollection<Item> {
  singular: string;
  plural: string;
  fields: Map<string, ResolvedField<Item>>;
  /** Look up a field by key; throws a clear error for unknown keys. */
  field(key: string): ResolvedField<Item>;
}

function titleCase(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * Fill defaults and check that the id, search, filters and any `extraKeys` are defined fields.
 * `module` names the trope in error messages.
 */
export function resolveCollection<Item>(
  config: CollectionConfig<Item, string>,
  module: string,
  extraKeys: (string | undefined)[] = [],
): ResolvedCollection<Item> {
  const fields = new Map<string, ResolvedField<Item>>();
  for (const def of config.fields) {
    if (fields.has(def.key)) throw new Error(`tropes/${module}: duplicate field "${def.key}"`);
    fields.set(def.key, {
      key: def.key,
      label: def.label ?? titleCase(def.key),
      type: def.type ?? "text",
      description: def.description,
      options: def.options && normalizeOptions(def.options),
      read: def.value ?? ((item) => (item as Record<string, unknown>)[def.key]),
      render: def.render,
    });
  }

  const field = (key: string) => {
    const found = fields.get(key);
    if (!found) throw new Error(`tropes/${module}: "${key}" is not one of the fields`);
    return found;
  };

  const referenced = [config.id, ...(config.search ?? []), ...(config.filters ?? []), ...extraKeys];
  for (const key of referenced) if (key !== undefined) field(key);

  return {
    singular: config.name.singular,
    plural: config.name.plural ?? `${config.name.singular}s`,
    fields,
    field,
  };
}
