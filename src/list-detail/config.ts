import {
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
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
  /**
   * Keep the open item in the URL so it can be linked, bookmarked and fetched by agents.
   * "query" (default) uses ?<param>=<id>, "hash" uses #<param>=<id>, "none" keeps it in memory.
   */
  routing?: "query" | "hash" | "none";
  /** URL parameter name. Default: the singular name. */
  param?: string;
  labels?: Partial<ListDetailLabels>;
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
      ...config.labels,
    },
  };
}
