import {
  type AnyComputed,
  type FieldKey,
  resolveCollection,
  type CollectionConfig,
  type ResolvedCollection,
  type ResolvedField,
} from "../shared/collection";
import { isGroup, type FieldGroup, type FieldSpec, type SubmitResult, type Values } from "../form/config";
import type { KnownOptions, ValuesOf } from "../form/values";
import type { StandardSchemaV1 } from "../schema/standard-schema";

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Marks an edit field as the form's own: it isn't on the item, so it starts empty. `onSave` gets its value. */
interface FormOnly {
  formOnly: true;
}

/** A form field named after one of the item's fields, or marked `formOnly`. */
export type EditField<Name extends string = string> = (FieldSpec & { name: Name }) | (FieldSpec & FormOnly);

export type EditFieldGroup<Name extends string = string> = Omit<FieldGroup, "fields"> & { fields: readonly EditField<Name>[] };

type OwnNames<S> = S extends { legend: string; fields: infer G extends readonly unknown[] }
  ? OwnNames<G[number]>
  : S extends FormOnly
    ? never
    : S extends { name: infer N extends string }
      ? N
      : never;

type LooseField = FieldSpec & { formOnly?: true };

/** An edit form's fields as written in a config: the constraint `defineDetail` and friends infer from. */
export type EditFields = readonly (LooseField | (Omit<FieldGroup, "fields"> & { fields: readonly LooseField[] }))[];

type NamedIn<S, Name extends string> = S extends { legend: string; fields: infer G }
  ? { [K in keyof S]: K extends "fields" ? NamedAfter<G, Name> : S[K] }
  : S extends FormOnly
    ? S
    : S extends { name: infer N }
      ? string extends N // a field made elsewhere, checked at setup instead
        ? S
        : [N] extends [Name]
          ? S
          : S & FormOnly // so the error says what's missing, unless it's a typo
      : S;

/** The same fields, accepting only the item's fields as names, unless marked `formOnly`. */
type NamedAfter<F, Name extends string> = { [I in keyof F]: NamedIn<F[I], Name> };

export interface EditConfig<Item, Name extends string = string> {
  /**
   * The edit form's fields (the form trope's field specs). Each is named after one of the item's fields,
   * which prefills it, or marked `formOnly: true`. Default: the
   * title, the body, then each detail field (never the id), by type: text, textarea for longtext, number, date, url for
   * url and image, checkbox for boolean, and comma-separated text for tags.
   */
  fields?: (EditField<Name> | EditFieldGroup<Name>)[];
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

type OnSave<Item, F extends EditFields> = (item: NoInfer<Item>, values: ValuesOf<F>) => ReturnType<EditConfig<NoInfer<Item>>["onSave"]>;

/** `edit` as written inside `defineDetail` and `defineListDetail`, which type `onSave`'s values from `fields`. */
export type EditFor<Item, Name extends string, F extends EditFields> = Omit<EditConfig<NoInfer<Item>>, "fields" | "onSave"> & {
  // With the type arguments written out nothing is inferred: F is EditFields, and the plain type applies.
  fields?: F & KnownOptions<F, "formOnly"> & (EditFields extends F ? readonly (EditField<NoInfer<Name>> | EditFieldGroup<NoInfer<Name>>)[] : NamedAfter<F, NoInfer<Name>>);
  onSave: OnSave<Item, F>;
};

/**
 * An edit config whose `onSave` knows its values from `fields`. You only need it when you write the item
 * type out, as in `defineDetail<Batch>({ ... })`, or keep `edit` apart from the config around it; then write
 * the item type here too, on `onSave`'s first parameter.
 */
export function defineEdit<Item, const F extends EditFields>(
  edit: Omit<EditConfig<Item>, "fields" | "onSave"> & {
    fields: F & KnownOptions<F, "formOnly">;
    onSave: (item: Item, values: ValuesOf<F>) => ReturnType<EditConfig<Item>["onSave"]>;
  },
): EditConfig<Item, OwnNames<F[number]>> {
  return edit as unknown as EditConfig<Item, OwnNames<F[number]>>;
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
  edit?: EditConfig<Item, NoInfer<FieldKey<Item, Computed>>>;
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
  /** The Save button while onSave runs. */
  saving: string;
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

export function defineDetail<Item, Computed extends string = AnyComputed<Item>, const F extends EditFields = EditFields>(
  config: Omit<DetailConfig<Item, Computed>, "edit"> & { edit?: EditFor<Item, FieldKey<Item, Computed>, F> },
): DetailConfig<Item, Computed> {
  return config as unknown as DetailConfig<Item, Computed>;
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
    saving: "Saving…",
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
  module: string,
): ResolvedDetail<Item> {
  const { field, fields } = collection;
  for (const spec of (content.edit?.fields ?? []).flatMap((f): readonly EditField[] => (isGroup(f) ? f.fields : [f as EditField]))) {
    if (!("formOnly" in spec) && !fields.has(spec.name)) {
      throw new Error(`tropes/${module}: edit has "${spec.name}", which isn't one of the fields. If it's only for the form, mark it \`formOnly: true\``);
    }
  }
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
  }, "detail");
}
