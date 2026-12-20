import { resolveConfig, type FieldType, type ListDetailConfig, type ResolvedField } from "./config";
import { distinctValues, loadItems, queryItems } from "./core";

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
 * The agent surface of a list-detail config: tool definitions plus a handler that answers them
 * from the same items and the same search/filter logic the UI uses. Tropes stays UI only: you
 * expose these through whatever you run (an MCP server, an API route, a chat app's tool loop).
 */
export function createAgentTools<Item>(config: ListDetailConfig<Item>): AgentTools {
  const resolved = resolveConfig(config);
  const { singular, plural } = resolved;
  const { list } = config;
  const listName = `list_${snake(plural)}`;
  const getName = `get_${snake(singular)}`;
  const about = config.description ? ` ${config.description}` : "";

  const summaryKeys = [
    config.id,
    list.title,
    ...[list.subtitle, ...(list.meta ?? [])].filter((k): k is string => k !== undefined),
  ].filter((key, i, all) => all.indexOf(key) === i);
  const allKeys = [...resolved.fields.keys()];

  const describe = (keys: string[]): JsonSchema => ({
    type: "object",
    properties: Object.fromEntries(
      keys.map((key) => {
        const f = resolved.field(key);
        const description = f.description ?? f.label;
        return [key, { ...fieldSchemas[f.type], description }];
      }),
    ),
    required: [config.id],
  });

  const listProps: Record<string, JsonSchema> = {};
  if (list.search?.length) {
    const where = list.search.map((k) => resolved.field(k).label.toLowerCase()).join(", ");
    listProps.query = { type: "string", description: `Case-insensitive text to look for in: ${where}.` };
  }
  for (const key of list.filters ?? []) {
    listProps[key] = {
      type: "string",
      description: `Only ${plural} whose ${resolved.field(key).label.toLowerCase()} includes this exact value. Valid values are listed in the "facets" of any ${listName} result.`,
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
      const items = await loadItems(config);

      if (name === listName) {
        const filters: Record<string, string> = {};
        for (const key of list.filters ?? []) {
          if (typeof args[key] === "string") filters[key] = args[key];
        }
        const text = typeof args.query === "string" ? args.query : "";
        const limit = Math.min(Math.max(Number(args.limit ?? 20) || 20, 1), 100);
        const offset = Math.max(Number(args.offset ?? 0) || 0, 0);
        const matches = queryItems(resolved, items, { text, filters });
        return {
          total: matches.length,
          offset,
          items: matches.slice(offset, offset + limit).map((item) => project(item, summaryKeys)),
          facets: Object.fromEntries(
            (list.filters ?? []).map((key) => [key, distinctValues(resolved.field(key), items)]),
          ),
        };
      }

      if (name === getName) {
        const idField = resolved.field(config.id);
        const item = items.find((i) => String(idField.read(i)) === String(args.id));
        if (!item) return { error: `No ${singular} with id "${String(args.id)}".` };
        return project(item, allKeys);
      }

      throw new Error(`Unknown tool "${name}". Known: ${tools.map((t) => t.name).join(", ")}`);
    },
  };
}
