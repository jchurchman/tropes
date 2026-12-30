import {
  type AnyComputed,
  type FieldKey,
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import type { FieldGroup, FieldSpec, SubmitResult, Values } from "../form/config";
import type { Fields, ValuesOf } from "../form/values";
import type { StandardSchemaV1 } from "../schema/standard-schema";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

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
   * `{ item }` with the updated item to show it at once; return nothing and set the new item yourself.
   */
  onSave: (item: Item, values: Values) => void | SubmitResult | { item: Item } | Promise<void | SubmitResult | { item: Item }>;
  /**
   * Called when someone cancels with unsaved changes. Return true to drop them, or false to keep
   * editing. Without it, Cancel always drops them.
   */
  confirmDiscard?: (item: Item) => boolean | Promise<boolean>;
}

/**
 * An edit config whose `onSave` knows its values from `fields`. Inside a config with an item type,
 * `onSave` gets that item too.
 */
export function defineEdit<Item, const F extends Fields>(
  edit: Omit<EditConfig<Item>, "fields" | "onSave"> & {
    fields: F;
    onSave: (item: Item, values: ValuesOf<F>) => ReturnType<EditConfig<Item>["onSave"]>;
  },
): EditConfig<Item> {
  return edit as unknown as EditConfig<Item>;
}

/** How one item is shown: shared by `<trope-detail>` and list-detail's detail view. */
export interface DetailContent<Item, Computed extends string = AnyComputed<Item>> {
  detail?: {
    /**
     * A field shown as the detail's main content, right under the heading and without a label,
     * e.g. an article's body. It's left out of the default `fields`.
     */
    body?: NoInfer<FieldKey<Item, Computed>>;
    /** Fields shown in the detail view, in order. Default: every field except the id, title and body. */
    fields?: NoInfer<FieldKey<Item, Computed>>[];
  };
  /** Adds an Edit button that swaps the fields for a form. */
  edit?: EditConfig<Item>;
  /** Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener. */
  onUnsaved?: (unsaved: boolean) => void;
  /** The level of the item's heading, and of the "doesn't exist" heading. Default 2. */
  heading?: HeadingLevel;
}

export interface DetailLabels {
  loading: string;
  notFound: string;
  edit: string;
  save: string;
  saved: string;
}

export interface DetailConfig<Item = Record<string, unknown>, Computed extends string = AnyComputed<Item>>
  extends Pick<CollectionConfig<Item, Computed>, "name" | "description" | "id" | "fields">,
    DetailContent<Item, Computed> {
  /** Field shown as the item's heading. */
  title: NoInfer<FieldKey<Item, Computed>>;
  /** A link above the item, e.g. back to the board it was opened from. */
  back?: { href: string; label: string };
  /**
   * Called with the href when someone clicks the back link; pass it to your router. Without it the
   * browser follows the link. New-tab clicks are always the browser's.
   */
  onNavigate?: (href: string) => void;
  labels?: Partial<DetailLabels>;
}

export function defineDetail<Item, Computed extends string = AnyComputed<Item>>(config: DetailConfig<Item, Computed>): DetailConfig<Item, Computed> {
  return config;
}

export interface ResolvedDetail<Item> extends ResolvedCollection<Item> {
  id: string;
  title: ResolvedField<Item>;
  body?: ResolvedField<Item>;
  detailFields: ResolvedField<Item>[];
  edit?: EditConfig<Item>;
  heading: HeadingLevel;
  labels: DetailLabels;
}

export function detailLabels(singular: string): DetailLabels {
  return {
    loading: `Loading ${singular}…`,
    notFound: `That ${singular} doesn't exist.`,
    edit: `Edit ${singular}`,
    save: "Save changes",
    saved: "Saved.",
  };
}

/** The detail half of a resolved collection; list-detail makes one for its open item. */
export function resolveDetailContent<Item>(
  collection: ResolvedCollection<Item>,
  id: string,
  title: string,
  content: DetailContent<Item, string>,
  labels: DetailLabels,
): ResolvedDetail<Item> {
  const { field, fields } = collection;
  const body = content.detail?.body;
  return {
    ...collection,
    id,
    title: field(title),
    body: body === undefined ? undefined : field(body),
    detailFields: content.detail?.fields
      ? content.detail.fields.map(field)
      : [...fields.values()].filter((f) => f.key !== title && f.key !== id && f.key !== body),
    edit: content.edit,
    heading: content.heading ?? 2,
    labels,
  };
}

export function resolveDetail<Item>(config: DetailConfig<Item, string>): ResolvedDetail<Item> {
  const collection = resolveCollection(config, "detail", [config.title, config.detail?.body, ...(config.detail?.fields ?? [])]);
  return resolveDetailContent(collection, config.id, config.title, config, {
    ...detailLabels(collection.singular),
    ...config.labels,
  });
}
