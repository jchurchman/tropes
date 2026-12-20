export type FieldType =
  | "text"
  | "longtext"
  | "number"
  | "date"
  | "url"
  | "image"
  | "tags"
  | "boolean";

export interface FieldDef<Item> {
  /** Property name on the item, or any unique name when `value` computes it. */
  key: string;
  label?: string;
  /** How to display and describe the value. Default "text". */
  type?: FieldType;
  /** Compute the value instead of reading item[key]. */
  value?: (item: Item) => unknown;
  /** Explains the field to agents (goes into tool and JSON schemas). */
  description?: string;
}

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

export interface ListDetailConfig<Item = Record<string, unknown>> {
  /** What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s". */
  name: { singular: string; plural?: string };
  /** The items, or a function that loads them. Tropes is UI only: you own the fetching. */
  items: readonly Item[] | (() => readonly Item[] | Promise<readonly Item[]>);
  /** Key of the field holding each item's unique, URL-safe id. */
  id: string;
  fields: FieldDef<Item>[];
  list: {
    /** Field shown as each row's name. */
    title: string;
    subtitle?: string;
    image?: string;
    /** Small extra fields under the title, e.g. year and tags. */
    meta?: string[];
    /** Fields the search box looks in. Omit for no search box. */
    search?: string[];
    /** Fields offered as dropdown filters. */
    filters?: string[];
    sort?: { key: string; direction?: "asc" | "desc" };
  };
  detail?: {
    /** Fields shown in the detail view, in order. Default: every field except the title. */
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
  /** One or two sentences telling agents what this collection is. */
  description?: string;
}

export function defineListDetail<Item>(config: ListDetailConfig<Item>): ListDetailConfig<Item> {
  return config;
}

export interface ResolvedField<Item> {
  key: string;
  label: string;
  type: FieldType;
  description?: string;
  read: (item: Item) => unknown;
}

export interface ResolvedConfig<Item> {
  config: ListDetailConfig<Item>;
  singular: string;
  plural: string;
  fields: Map<string, ResolvedField<Item>>;
  detailFields: ResolvedField<Item>[];
  labels: ListDetailLabels;
  field(key: string): ResolvedField<Item>;
}

function titleCase(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Fill defaults and check that every key the config refers to is a defined field. */
export function resolveConfig<Item>(config: ListDetailConfig<Item>): ResolvedConfig<Item> {
  const fields = new Map<string, ResolvedField<Item>>();
  for (const def of config.fields) {
    if (fields.has(def.key)) throw new Error(`tropes/list-detail: duplicate field "${def.key}"`);
    fields.set(def.key, {
      key: def.key,
      label: def.label ?? titleCase(def.key),
      type: def.type ?? "text",
      description: def.description,
      read: def.value ?? ((item) => (item as Record<string, unknown>)[def.key]),
    });
  }

  const field = (key: string) => {
    const found = fields.get(key);
    if (!found) throw new Error(`tropes/list-detail: "${key}" is not one of the fields`);
    return found;
  };

  const { list } = config;
  const referenced = [
    config.id,
    list.title,
    list.subtitle,
    list.image,
    list.sort?.key,
    ...(list.meta ?? []),
    ...(list.search ?? []),
    ...(list.filters ?? []),
    ...(config.detail?.fields ?? []),
  ];
  for (const key of referenced) if (key !== undefined) field(key);

  const singular = config.name.singular;
  const plural = config.name.plural ?? `${singular}s`;

  return {
    config,
    singular,
    plural,
    fields,
    field,
    detailFields: config.detail?.fields
      ? config.detail.fields.map(field)
      : [...fields.values()].filter((f) => f.key !== list.title && f.key !== config.id),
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
