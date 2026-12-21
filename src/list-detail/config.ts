import {
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import { resolveDetailContent, type DetailContent, type ResolvedDetail } from "../detail/config";
import type { Sort } from "../shared/query";

export type { FieldDef, FieldType, ResolvedField } from "../shared/collection";
export type { EditConfig, HeadingLevel } from "../detail/config";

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

export interface ListDetailConfig<Item = Record<string, unknown>> extends CollectionConfig<Item>, DetailContent<Item> {
  list: {
    /** Field shown as each row's name. */
    title: string;
    subtitle?: string;
    image?: string;
    /** Small extra fields under the title, e.g. year and tags. */
    meta?: string[];
    sort?: Sort;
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
}

export function defineListDetail<Item>(config: ListDetailConfig<Item>): ListDetailConfig<Item> {
  return config;
}

export interface ResolvedConfig<Item> extends ResolvedCollection<Item> {
  config: ListDetailConfig<Item>;
  detailFields: ResolvedField<Item>[];
  labels: ListDetailLabels;
  /** The open item's half: what `<trope-detail>` would show for it. */
  view: ResolvedDetail<Item>;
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
  const { singular, plural } = collection;
  const labels: ListDetailLabels = {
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
  };
  const view = resolveDetailContent(collection, config.id, list.title, config, labels);
  return { ...collection, config, detailFields: view.detailFields, labels, view };
}
