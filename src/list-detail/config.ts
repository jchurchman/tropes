import {
  type AnyComputed,
  type FieldKey,
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import { resolveDetailContent, type DetailContent, type EditFields, type EditFor, type ResolvedDetail } from "../detail/config";
import type { FullQuery } from "../shared/held-query";
import type { Sort } from "../shared/query";

export type { FieldDef, FieldKey, FieldType, ResolvedField } from "../shared/collection";
export { defineEdit, type EditConfig, type EditField, type EditFieldGroup, type EditFields, type EditFor, type HeadingLevel } from "../detail/config";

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
  /** The Save button while onSave runs. */
  saving: string;
  saved: string;
}

export interface ListDetailConfig<Item = Record<string, unknown>, Computed extends string = AnyComputed<Item>> extends CollectionConfig<Item, Computed>, DetailContent<Item, Computed> {
  list: {
    /** Field shown as each row's name. */
    title: NoInfer<FieldKey<Item, Computed>>;
    subtitle?: NoInfer<FieldKey<Item, Computed>>;
    image?: NoInfer<FieldKey<Item, Computed>>;
    /** Small extra fields under the title, e.g. year and tags. */
    meta?: NoInfer<FieldKey<Item, Computed>>[];
    sort?: Sort<NoInfer<FieldKey<Item, Computed>>>;
  };
  /** The URL that shows an item, or the list for null. Your app decides what its URLs look like. */
  itemHref: (id: string | null) => string;
  /**
   * Called with the href when someone opens an item or goes back to the list; pass it to your router,
   * then set the element's `openId`. Without it the browser follows the link. New-tab clicks are
   * always the browser's.
   */
  onNavigate?: (href: string) => void;
  /**
   * Hands the search and filters to your app. Called with the whole query when someone changes part of it;
   * nothing changes on screen until you set the element's `query`. Without it, the element keeps them
   * itself, and forgets them when it leaves the page.
   */
  onQuery?: (query: FullQuery) => void;
  labels?: Partial<ListDetailLabels>;
}

export function defineListDetail<Item, Computed extends string = AnyComputed<Item>, const F extends EditFields = EditFields>(
  config: Omit<ListDetailConfig<Item, Computed>, "edit"> & { edit?: EditFor<Item, FieldKey<Item, Computed>, F> },
): ListDetailConfig<Item, Computed> {
  return config as unknown as ListDetailConfig<Item, Computed>;
}

export interface ResolvedConfig<Item> extends ResolvedCollection<Item> {
  config: ListDetailConfig<Item, string>;
  detailFields: ResolvedField<Item>[];
  labels: ListDetailLabels;
  /** The open item's half: what `<trope-detail>` would show for it. */
  view: ResolvedDetail<Item>;
}

export function resolveConfig<Item>(config: ListDetailConfig<Item, string>): ResolvedConfig<Item> {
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
    saving: "Saving…",
    saved: "Saved.",
    ...config.labels,
  };
  const view = resolveDetailContent(collection, config.id, list.title, config, labels, "list-detail");
  return { ...collection, config, detailFields: view.detailFields, labels, view };
}
