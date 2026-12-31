import {
  type AnyComputed,
  type FieldKey,
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import type { FullTableQuery } from "../shared/held-query";
import type { Sort } from "../shared/query";

export interface TableLabels {
  caption: string;
  search: string;
  allOption: string;
  loading: string;
  loadFailed: string;
  empty: string;
  previous: string;
  next: string;
  pagination: string;
  page: (page: number, pages: number) => string;
  count: (n: number, singular: string, plural: string) => string;
}

export interface TableConfig<Item = Record<string, unknown>, Computed extends string = AnyComputed<Item>> extends CollectionConfig<Item, Computed> {
  /** Field keys shown as columns, in order. Default: every field except the id. */
  columns?: NoInfer<FieldKey<Item, Computed>>[];
  /** Column whose cell names the row (a <th scope="row">). Default: the first column. */
  rowHeader?: NoInfer<FieldKey<Item, Computed>>;
  /** Initial sort. */
  sort?: Sort<NoInfer<FieldKey<Item, Computed>>>;
  /** Columns the user can sort by clicking their header. Default: all of them. */
  sortable?: NoInfer<FieldKey<Item, Computed>>[];
  /** Rows per page. Default: no paging. */
  pageSize?: number;
  /** Turns the row header into a link, e.g. to the item's list-detail page. */
  rowHref?: (id: string, item: Item) => string;
  /**
   * Called with the href when someone clicks a row's link; pass it to your router. Without it the
   * browser follows the link. New-tab clicks are always the browser's.
   */
  onNavigate?: (href: string) => void;
  /**
   * Hands the search, filters, sort and page to your app. Called with the whole query when someone changes
   * part of it; nothing changes on screen until you set the element's `query`. Without it, the table keeps
   * them itself, and forgets them when it leaves the page.
   */
  onQuery?: (query: FullTableQuery) => void;
  labels?: Partial<TableLabels>;
}

export function defineTable<Item, Computed extends string = AnyComputed<Item>>(config: TableConfig<Item, Computed>): TableConfig<Item, Computed> {
  return config;
}

export interface ResolvedTable<Item> extends ResolvedCollection<Item> {
  config: TableConfig<Item, string>;
  columns: ResolvedField<Item>[];
  rowHeader: ResolvedField<Item>;
  sortable: Set<string>;
  labels: TableLabels;
}

export function resolveTable<Item>(config: TableConfig<Item, string>): ResolvedTable<Item> {
  const collection = resolveCollection(config, "table", [
    ...(config.columns ?? []),
    ...(config.sortable ?? []),
    config.rowHeader,
    config.sort?.key,
  ]);
  const columns = config.columns
    ? config.columns.map(collection.field)
    : [...collection.fields.values()].filter((f) => f.key !== config.id);
  const first = columns[0];
  if (!first) throw new Error("tropes/table: no columns to show");
  const rowHeader = config.rowHeader ? collection.field(config.rowHeader) : first;
  if (!columns.includes(rowHeader)) {
    throw new Error(`tropes/table: rowHeader "${rowHeader.key}" is not one of the columns`);
  }
  const caption = collection.plural.charAt(0).toUpperCase() + collection.plural.slice(1);

  return {
    ...collection,
    config,
    columns,
    rowHeader,
    sortable: new Set(config.sortable ?? columns.map((c) => c.key)),
    labels: {
      caption,
      search: `Search ${collection.plural}`,
      allOption: "All",
      loading: `Loading ${collection.plural}…`,
      loadFailed: `Couldn't load ${collection.plural}.`,
      empty: `No ${collection.plural} match.`,
      previous: "Previous",
      next: "Next",
      pagination: `${caption} pages`,
      page: (page, pages) => `Page ${page} of ${pages}`,
      count: (n, one, many) => `${n} ${n === 1 ? one : many}`,
      ...config.labels,
    },
  };
}
