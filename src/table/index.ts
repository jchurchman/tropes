import { collectionAgentTools, type AgentTools } from "../shared/agent";
import { resolveTable, type TableConfig } from "./config";

export { defineTable, resolveTable, type ResolvedTable, type TableConfig, type TableLabels } from "./config";
export { createTableController, type LoadStatus, type TableController, type TableState } from "./core";
export { htmlRenderer, type TableRenderer } from "./html-renderer";
export { TropeTableElement, defineTableElement } from "./element";
export type { CollectionConfig, FieldDef, FieldKey, FieldType } from "../shared/collection";
export type { Sort } from "../shared/query";
export type { AgentTools, JsonSchema, ToolDefinition } from "../shared/agent";

/** Agent tools for a table config; list results carry the table's columns. */
export function createAgentTools<Item>(config: TableConfig<Item, string>): AgentTools {
  return collectionAgentTools(config, resolveTable(config).columns.map((c) => c.key));
}
export type { Option } from "../shared/options";
export type { FullQuery, FullTableQuery, TableQuery } from "../shared/held-query";
export type { Query } from "../shared/query";
