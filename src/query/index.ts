import { resolveCollection, type CollectionConfig } from "../shared/collection";
import { distinctValues, queryItems, type Query } from "../shared/query";

export type { CollectionConfig, FieldDef, FieldKey, FieldType } from "../shared/collection";
export type { Query, Sort } from "../shared/query";

/**
 * Search, filter and sort items exactly as list-detail and table do in the browser: text matches
 * anywhere in the collection's `search` fields (case-insensitive), filters match exact values (any
 * tag, for tag fields), and sort compares numbers, dates and text naturally. No DOM: use it in a
 * "source" items function, on a server, or in tests.
 */
export function searchItems<Item>(collection: CollectionConfig<Item, string>, items: readonly Item[], query: Query): Item[] {
  return queryItems(collection, resolveCollection(collection, "query"), items, query);
}

/** Every distinct value of a field across items, sorted: the choices for a filter. */
export function filterValues<Item>(collection: CollectionConfig<Item, string>, key: string, items: readonly Item[]): string[] {
  return distinctValues(resolveCollection(collection, "query").field(key), items);
}
export type { Option } from "../shared/options";
