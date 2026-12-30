import { collectionAgentTools, type AgentTools } from "../shared/agent";
import type { ListDetailConfig } from "./config";

/** Agent tools for a list-detail config; list results carry the fields its rows show. */
export function createAgentTools<Item>(config: ListDetailConfig<Item, string>): AgentTools {
  const { title, subtitle, meta = [] } = config.list;
  const summary = [title, subtitle, ...meta].filter((k): k is string => k !== undefined);
  return collectionAgentTools(config, summary);
}
