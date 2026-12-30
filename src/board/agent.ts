import { collectionAgentTools, type AgentTools } from "../shared/agent";
import { loadItems } from "../shared/query";
import { groupCards, resolveBoard, type BoardConfig } from "./core";

/**
 * Agent tools for a board: list_<plural> and get_<singular> (summaries carry the title, column and
 * meta fields), plus move_<singular>({ id, column, position? }), which goes through the same
 * onMove. position counts from 1 and defaults to the end of the column.
 */
export function createAgentTools<Item>(config: BoardConfig<Item, string>): AgentTools {
  const resolved = resolveBoard(config);
  const { board } = config;
  const base = collectionAgentTools(config, [board.title, board.column, ...(board.meta ?? [])]);
  const name = `move_${resolved.singular.replace(/[^A-Za-z0-9]+/g, "_").toLowerCase()}`;
  const columnIds = resolved.columns.map((c) => c.id);

  return {
    ...base,
    tools: [
      ...base.tools,
      {
        name,
        description: `Move a ${resolved.singular} to a column (${resolved.columns.map((c) => `${c.id}: ${c.label}`).join(", ")}), optionally at a position.`,
        inputSchema: {
          type: "object",
          properties: {
            id: { type: "string", description: `The ${resolved.singular}'s id.` },
            column: { type: "string", enum: columnIds },
            position: { type: "integer", minimum: 1, description: "1 is the top. Default: the bottom." },
          },
          required: ["id", "column"],
          additionalProperties: false,
        },
      },
    ],
    async call(tool, args) {
      if (tool !== name) return base.call(tool, args);
      const items = await loadItems(config);
      const idField = resolved.field(config.id);
      const item = items.find((i) => String(idField.read(i)) === String(args.id));
      if (!item) return { error: `No ${resolved.singular} with id "${String(args.id)}".` };
      const column = String(args.column);
      if (!columnIds.includes(column)) return { error: `No column "${column}". Columns: ${columnIds.join(", ")}.` };
      const others = groupCards(resolved, items)[column]!.filter((x) => x !== String(args.id));
      const index = typeof args.position === "number" ? Math.min(Math.max(args.position - 1, 0), others.length) : others.length;
      const result = await config.onMove(item, { column, index, before: others[index - 1], after: others[index] });
      if (result && result.error) return { error: result.error };
      return { ok: true, column, position: index + 1 };
    },
  };
}
