import { describe, expect, it } from "vitest";
import { createAgentTools } from "../list-detail/agent";
import { defineListDetail } from "../list-detail/config";
import { collectionAgentTools } from "./agent";

const config = defineListDetail({
  name: { singular: "project" },
  description: "Portfolio projects.",
  items: [
    { slug: "tropes", name: "tropes", status: "Active", started: "2026-12-20", stack: ["TypeScript"] },
    { slug: "notes", name: "Setup notes", status: "Paused", started: "2026-01-01", stack: ["Markdown"] },
  ],
  id: "slug",
  fields: [
    { key: "slug" },
    { key: "name" },
    { key: "status" },
    { key: "started", type: "date" },
    { key: "stack", type: "tags", description: "Languages used." },
  ],
  search: ["name"],
  filters: ["status", "stack"],
  list: { title: "name", meta: ["status"] },
  itemHref: (id) => (id ? `/${id}` : "/"),
});

describe("createAgentTools", () => {
  const agent = createAgentTools(config);

  it("names tools after the collection and describes filters", () => {
    expect(agent.tools.map((t) => t.name)).toEqual(["list_projects", "get_project"]);
    const props = agent.tools[0]!.inputSchema.properties as Record<string, unknown>;
    expect(Object.keys(props)).toEqual(["query", "status", "stack", "limit", "offset"]);
    expect(agent.tools[0]!.description).toContain("Portfolio projects.");
  });

  it("builds an item schema from field types", () => {
    const props = agent.itemSchema.properties as Record<string, Record<string, unknown>>;
    expect(props.started).toMatchObject({ type: "string", format: "date" });
    expect(props.stack).toMatchObject({ type: "array", description: "Languages used." });
  });

  it("lists with filters, summaries and facets", async () => {
    const result = await agent.call("list_projects", { stack: "TypeScript" });
    expect(result).toEqual({
      total: 1,
      offset: 0,
      items: [{ slug: "tropes", name: "tropes", status: "Active" }],
      facets: { status: ["Active", "Paused"], stack: ["Markdown", "TypeScript"] },
    });
  });

  it("pages with limit and offset", async () => {
    const result = (await agent.call("list_projects", { limit: 1, offset: 1 })) as { items: unknown[]; total: number };
    expect(result.total).toBe(2);
    expect(result.items).toHaveLength(1);
  });

  it("gets one item in full, or says it's missing", async () => {
    expect(await agent.call("get_project", { id: "notes" })).toMatchObject({
      name: "Setup notes",
      stack: ["Markdown"],
    });
    expect(await agent.call("get_project", { id: "x" })).toEqual({ error: 'No project with id "x".' });
  });

  it("defaults list summaries to every field for a plain collection", async () => {
    const plain = collectionAgentTools({ ...config, filters: undefined });
    const result = (await plain.call("list_projects", { limit: 1 })) as { items: object[] };
    expect(Object.keys(result.items[0]!)).toEqual(["slug", "name", "status", "started", "stack"]);
  });

  it("rejects unknown tools", async () => {
    await expect(agent.call("delete_project", {})).rejects.toThrow("Unknown tool");
  });
});
