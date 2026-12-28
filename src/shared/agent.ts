import {
  resolveCollection,
  type CollectionConfig,
  type FieldType,
  type ResolvedField,
} from "./collection";
import { distinctValues, loadItems, queryItems } from "./query";

/** JSON Schema, as plain data. */
export type JsonSchema = Record<string, unknown>;

/**
 * A tool definition in the shape MCP servers use (`inputSchema`). The Anthropic and OpenAI APIs
 * take the same three things under slightly different keys.
 */
export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: JsonSchema;
}

export interface AgentTools {
  tools: ToolDefinition[];
  /** JSON Schema for one full item, as get_<singular> returns it. */
  itemSchema: JsonSchema;
  /** Run a tool by name with the arguments an agent sent. */
  call(name: string, args: Record<string, unknown>): Promise<unknown>;
}

const fieldSchemas: Record<FieldType, JsonSchema> = {
  text: { type: "string" },
  longtext: { type: "string" },
  number: { type: "number" },
  date: { type: "string", format: "date" },
  url: { type: "string", format: "uri" },
  image: { type: "string", format: "uri" },
  tags: { type: "array", items: { type: "string" } },
  boolean: { type: "boolean" },
};

/** A field's options as an enum of stored values, in the type they're stored as. */
function enumOf<Item>({ options, type }: ResolvedField<Item>): JsonSchema {
  if (!options || type === "boolean") return {};
  return { enum: options.map((o) => (type === "number" ? Number(o.value) : o.value)) };
}

function schemaOf<Item>(field: ResolvedField<Item>): JsonSchema {
  if (field.type === "tags") return { type: "array", items: { type: "string", ...enumOf(field) } };
  return { ...fieldSchemas[field.type], ...enumOf(field) };
}

/** What each stored value means, e.g. " (ready: Ready to drink)", if any label says more than its value. */
function legend<Item>({ options = [] }: ResolvedField<Item>): string {
  if (options.every((o) => o.label === o.value)) return "";
  return ` (${options.map((o) => `${o.value}: ${o.label}`).join(", ")})`;
}

function snake(name: string): string {
  return name
    .trim()
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toLowerCase();
}

function toJson<Item>(field: ResolvedField<Item>, item: Item): unknown {
  const value = field.read(item);
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return value;
}

/**
 * The agent surface of a collection: tool definitions plus a handler that answers them from the
 * same items and the same search/filter logic the UI uses. `summary` lists the fields each
 * list result carries (default: all). Tropes stays UI only: you expose these through whatever
 * you run (an MCP server, an API route, a chat app's tool loop).
 */
export function collectionAgentTools<Item>(
  config: CollectionConfig<Item, string>,
  summary?: string[],
): AgentTools {
  if (config.items === undefined) {
    throw new Error("tropes: createAgentTools needs `items` in the config, e.g. createAgentTools({ ...config, items: () => currentItems })");
  }
  const resolved = resolveCollection(config, "agent", summary);
  const { singular, plural } = resolved;
  const listName = `list_${snake(plural)}`;
  const getName = `get_${snake(singular)}`;
  const about = config.description ? ` ${config.description}` : "";

  const allKeys = [...resolved.fields.keys()];
  const summaryKeys = [config.id, ...(summary ?? allKeys)].filter(
    (key, i, all) => all.indexOf(key) === i,
  );

  const describe = (keys: string[]): JsonSchema => ({
    type: "object",
    properties: Object.fromEntries(
      keys.map((key) => {
        const f = resolved.field(key);
        const description = (f.description ?? f.label) + legend(f);
        return [key, { ...schemaOf(f), description }];
      }),
    ),
    required: [config.id],
  });

  const listProps: Record<string, JsonSchema> = {};
  if (config.search?.length) {
    const where = config.search.map((k) => resolved.field(k).label.toLowerCase()).join(", ");
    listProps.query = { type: "string", description: `Case-insensitive text to look for in: ${where}.` };
  }
  for (const key of config.filters ?? []) {
    const f = resolved.field(key);
    listProps[key] = {
      type: "string",
      ...(f.options ? { enum: f.options.map((o) => o.value) } : {}),
      description: `Only ${plural} whose ${f.label.toLowerCase()}${legend(f)} includes this exact value. Valid values are listed in the "facets" of any ${listName} result.`,
    };
  }
  listProps.limit = { type: "integer", minimum: 1, maximum: 100, default: 20 };
  listProps.offset = { type: "integer", minimum: 0, default: 0 };

  const tools: ToolDefinition[] = [
    {
      name: listName,
      description: `List ${plural}, with optional search and filters. Returns a short summary of each plus the total count and the values each filter accepts. Use ${getName} for everything about one ${singular}.${about}`,
      inputSchema: { type: "object", properties: listProps, additionalProperties: false },
    },
    {
      name: getName,
      description: `Get every field of one ${singular} by its id (from ${listName}).${about}`,
      inputSchema: {
        type: "object",
        properties: { id: { type: "string", description: `The ${singular}'s id.` } },
        required: ["id"],
        additionalProperties: false,
      },
    },
  ];

  const project = (item: Item, keys: string[]) =>
    Object.fromEntries(keys.map((k) => [k, toJson(resolved.field(k), item)]));

  return {
    tools,
    itemSchema: describe(allKeys),

    async call(name, args) {
      // With filtering "source", the items function answers the query itself.
      const source = config.filtering === "source";

      if (name === listName) {
        const filters: Record<string, string> = {};
        for (const key of config.filters ?? []) {
          if (typeof args[key] === "string") filters[key] = args[key];
        }
        const text = typeof args.query === "string" ? args.query : "";
        const limit = Math.min(Math.max(Number(args.limit ?? 20) || 20, 1), 100);
        const offset = Math.max(Number(args.offset ?? 0) || 0, 0);
        const items = await loadItems(config, { text, filters });
        const matches = source ? [...items] : queryItems(config, resolved, items, { text, filters });
        const all = source && (text || Object.keys(filters).length) ? await loadItems(config) : items;
        return {
          total: matches.length,
          offset,
          items: matches.slice(offset, offset + limit).map((item) => project(item, summaryKeys)),
          facets: Object.fromEntries(
            (config.filters ?? []).map((key) => [key, distinctValues(resolved.field(key), all)]),
          ),
        };
      }

      if (name === getName) {
        const items = await loadItems(config);
        const idField = resolved.field(config.id);
        const item = items.find((i) => String(idField.read(i)) === String(args.id));
        if (!item) return { error: `No ${singular} with id "${String(args.id)}".` };
        return project(item, allKeys);
      }

      throw new Error(`Unknown tool "${name}". Known: ${tools.map((t) => t.name).join(", ")}`);
    },
  };
}
