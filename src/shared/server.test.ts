// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

// Plain Node, with no simulated browser: what a server that imports tropes gets.

const modules = import.meta.glob<Record<string, unknown>>("../*/index.ts");

describe("without a browser", () => {
  it("really is", () => {
    expect([typeof HTMLElement, typeof document, typeof customElements]).toEqual(["undefined", "undefined", "undefined"]);
  });

  it("finds every module", () => {
    expect(Object.keys(modules).length).toBeGreaterThanOrEqual(11);
  });

  it.each(Object.keys(modules))("%s imports, and registering its element does nothing", async (path) => {
    const exports = await modules[path]!();
    const registers = Object.entries(exports).filter(([name]) => /^define\w+Element$/.test(name));
    for (const [, register] of registers) expect(register as () => void).not.toThrow();
  });

  it("runs the agent tools and llms.txt", async () => {
    const { createAgentTools, defineTable } = await import("../table");
    const tools = createAgentTools(
      defineTable({
        name: { singular: "batch", plural: "batches" },
        items: [{ id: "1", name: "Stout" }, { id: "2", name: "Mild" }],
        id: "id",
        fields: [{ key: "id" }, { key: "name" }],
        search: ["name"],
      }),
    );
    expect(await tools.call("list_batches", { query: "sto" })).toMatchObject({ items: [{ name: "Stout" }] });

    const { createAgentTools: boardTools, defineBoard } = await import("../board");
    const onMove = vi.fn();
    const board = boardTools(
      defineBoard({
        name: { singular: "task" },
        title: "Tasks",
        items: [{ id: "1", name: "Brew", stage: "todo" }],
        id: "id",
        fields: [{ key: "id" }, { key: "name" }, { key: "stage", options: ["todo", "done"] }],
        board: { column: "stage", title: "name" },
        onMove,
      }),
    );
    await board.call("move_task", { id: "1", column: "done" });
    expect(onMove).toHaveBeenCalledOnce();

    const { createFormTool, defineForm } = await import("../form");
    const onSubmit = vi.fn();
    const form = createFormTool(defineForm({ name: "contact", fields: [{ type: "email", name: "email", label: "Email", required: true }], onSubmit }));
    expect(await form.call({ email: "nope" })).toMatchObject({ ok: false });
    expect(await form.call({ email: "a@b.co" })).toEqual({ ok: true });
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ email: "a@b.co" });

    const { llmsTxt } = await import("../shell");
    expect(llmsTxt({ brand: { label: "Site", href: "/" }, nav: [{ label: "About", href: "/about" }] }, "https://x.dev")).toContain("[About](https://x.dev/about)");
  });
});
