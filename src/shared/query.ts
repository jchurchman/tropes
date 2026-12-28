import type { CollectionConfig, ResolvedCollection, ResolvedField } from "./collection";
import { optionLabel, withUnlisted } from "./options";

export interface Sort<Key extends string = string> {
  key: Key;
  direction?: "asc" | "desc";
}

export interface Query {
  text?: string;
  /** field key → required value. Empty strings are ignored. */
  filters?: Record<string, string>;
  sort?: Sort;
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

/** Compare two items by a field: in its options' order if it has them (unlisted values after). */
function compareBy<Item>(field: ResolvedField<Item>, a: Item, b: Item): number {
  const [x, y] = [field.read(a), field.read(b)];
  const { options } = field;
  if (options) {
    const rank = (value: unknown) => {
      const [first] = asStrings(value);
      if (first === undefined) return options.length + 1;
      const at = options.findIndex((o) => o.value === first);
      return at < 0 ? options.length : at;
    };
    const order = rank(x) - rank(y);
    if (order) return order;
  }
  return compare(x, y);
}

/**
 * Search, filter and sort. Shared by every data trope's UI and by the agent tools, so a person
 * and an agent asking the same question get the same answer.
 */
export function queryItems<Item>(
  config: CollectionConfig<Item, string>,
  resolved: ResolvedCollection<Item>,
  items: readonly Item[],
  query: Query,
): Item[] {
  const text = query.text?.trim().toLowerCase() ?? "";
  const searchFields = (config.search ?? []).map(resolved.field);
  const filters = Object.entries(query.filters ?? {})
    .filter(([, value]) => value !== "")
    .map(([key, value]) => [resolved.field(key), value] as const);

  const contains = (f: ResolvedField<Item>, item: Item) =>
    asStrings(f.read(item)).some((s) => s.toLowerCase().includes(text) || optionLabel(f.options, s).toLowerCase().includes(text));

  const matches = items.filter((item) => {
    if (text && !searchFields.some((f) => contains(f, item))) return false;
    return filters.every(([f, value]) => asStrings(f.read(item)).includes(value));
  });

  if (query.sort) {
    const by = resolved.field(query.sort.key);
    const sign = query.sort.direction === "desc" ? -1 : 1;
    matches.sort((a, b) => sign * compareBy(by, a, b));
  }
  return matches;
}

/** The values to filter by: every option in order, then others found in the items, A to Z. */
export function distinctValues<Item>(field: ResolvedField<Item>, items: readonly Item[]): string[] {
  const values = new Set(items.flatMap((item) => asStrings(field.read(item))));
  const found = [...values].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  return field.options ? withUnlisted(field.options, found).map((o) => o.value) : found;
}

export async function loadItems<Item>(config: CollectionConfig<Item, string>, query: Query = {}): Promise<readonly Item[]> {
  return typeof config.items === "function" ? await config.items(query) : (config.items ?? []);
}

/**
 * Asks `items` for a query and applies it the way the config says: filtered here for "local",
 * as returned for "source". Ignores answers that arrive after a newer request.
 */
export function createItemSource<Item>(config: CollectionConfig<Item, string>, resolved: ResolvedCollection<Item>) {
  const source = config.filtering === "source";
  let request = 0;
  return {
    /** True when the items function does the searching, so a new query means a new request. */
    source,
    /** Resolves undefined if a newer fetch started meanwhile. */
    async fetch(query: Query): Promise<readonly Item[] | undefined> {
      const mine = ++request;
      try {
        const items = await loadItems(config, query);
        return mine === request ? items : undefined;
      } catch (error) {
        if (mine === request) throw error;
        return undefined;
      }
    },
    /** Ignore the answer to any fetch still under way. */
    cancel() {
      request++;
    },
    /** The rows to show for a query, given what fetch returned. */
    apply(items: readonly Item[], query: Query): Item[] {
      return source ? [...items] : queryItems(config, resolved, items, query);
    },
  };
}

/** Why setting the app's items is refused when the items function answers each query itself. */
export const ITEMS_WITH_SOURCE = (module: string) =>
  `tropes/${module}: can't set items with filtering: "source", where the config's items function answers each search. Use one or the other.`;
