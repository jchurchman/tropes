import {
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import type { FieldGroup, FieldSpec, SubmitResult, Values } from "../form/config";
import type { StandardSchemaV1 } from "../schema/standard-schema";
import type { Sort } from "../shared/query";

export type { FieldDef, FieldType, ResolvedField } from "../shared/collection";

export interface ListDetailLabels {
  search: string;
  allOption: string;
  back: string;
  loading: string;
  loadFailed: string;
  empty: string;
  notFound: string;
  count: (n: number, singular: string, plural: string) => string;
  edit: string;
  save: string;
  saved: string;
}

export interface EditConfig<Item> {
  /**
   * The edit form's fields (the form trope's field specs; names match item fields). Default: the
   * title, the body, then each detail field (never the id), by type: text, textarea for longtext, number, date, url for
   * url and image, checkbox for boolean, and comma-separated text for tags.
   */
  fields?: (FieldSpec | FieldGroup)[];
  /** Extra validation over the form's values. */
  schema?: StandardSchemaV1;
  /**
   * Save the changes: tropes doesn't. Return errors to show them in the form; return
   * `{ item }` with the updated item to show it at once; return nothing and tropes asks
   * `items` again.
   */
  onSave: (item: Item, values: Values) => void | SubmitResult | { item: Item } | Promise<void | SubmitResult | { item: Item }>;
}

export interface ListDetailConfig<Item = Record<string, unknown>> extends CollectionConfig<Item> {
  list: {
    /** Field shown as each row's name. */
    title: string;
    subtitle?: string;
    image?: string;
    /** Small extra fields under the title, e.g. year and tags. */
    meta?: string[];
    sort?: Sort;
  };
  detail?: {
    /**
     * A field shown as the detail's main content, right under the heading and without a label,
     * e.g. an article's body. It's left out of the default `fields`.
     */
    body?: string;
    /** Fields shown in the detail view, in order. Default: every field except the title and body. */
    fields?: string[];
  };
  /** The URL that shows an item, or the list for null. Your app decides what its URLs look like. */
  itemHref: (id: string | null) => string;
  /**
   * Called with the href when someone opens an item or goes back to the list; pass it to your router,
   * then set the element's `openId`. Without it the browser follows the link. New-tab clicks are
   * always the browser's.
   */
  onNavigate?: (href: string) => void;
  labels?: Partial<ListDetailLabels>;
  /** Adds an Edit button to the detail view that swaps the fields for a form. */
  edit?: EditConfig<Item>;
}

export function defineListDetail<Item>(config: ListDetailConfig<Item>): ListDetailConfig<Item> {
  return config;
}

export interface ResolvedConfig<Item> extends ResolvedCollection<Item> {
  config: ListDetailConfig<Item>;
  detailFields: ResolvedField<Item>[];
  labels: ListDetailLabels;
}

export function resolveConfig<Item>(config: ListDetailConfig<Item>): ResolvedConfig<Item> {
  const { list } = config;
  if (!config.itemHref) throw new Error("tropes: list-detail needs `itemHref`, e.g. (id) => (id ? `/projects/${id}` : \"/projects\")");
  const collection = resolveCollection(config, "list-detail", [
    list.title,
    list.subtitle,
    list.image,
    list.sort?.key,
    ...(list.meta ?? []),
    config.detail?.body,
    ...(config.detail?.fields ?? []),
  ]);
  const { singular, plural, fields, field } = collection;

  return {
    ...collection,
    config,
    detailFields: config.detail?.fields
      ? config.detail.fields.map(field)
      : [...fields.values()].filter(
          (f) => f.key !== list.title && f.key !== config.id && f.key !== config.detail?.body,
        ),
    labels: {
      search: `Search ${plural}`,
      allOption: "All",
      back: `All ${plural}`,
      loading: `Loading ${plural}…`,
      loadFailed: `Couldn't load ${plural}.`,
      empty: `No ${plural} match.`,
      notFound: `That ${singular} doesn't exist.`,
      count: (n, one, many) => `${n} ${n === 1 ? one : many}`,
      edit: `Edit ${singular}`,
      save: "Save changes",
      saved: "Saved.",
      ...config.labels,
    },
  };
}
