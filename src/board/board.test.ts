import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgentTools, createBoardController, defineBoard, defineBoardElement, type BoardConfig, type TropeBoardElement } from ".";

interface Card {
  id: string;
  title: string;
  status: string;
}

const cards = (): Card[] => [
  { id: "a", title: "Write docs", status: "todo" },
  { id: "b", title: "Fix login", status: "todo" },
  { id: "c", title: "Ship tabs", status: "todo" },
  { id: "d", title: "Review form", status: "doing" },
];

const config = (onMove: BoardConfig<Card>["onMove"] = () => {}) =>
  defineBoard<Card>({
    name: { singular: "card" },
    title: "Tropes board",
    items: cards(),
    id: "id",
    fields: [{ key: "id" }, { key: "title" }, { key: "status" }],
    columns: [
      { id: "todo", label: "To do" },
      { id: "doing", label: "Doing", limit: 1 },
      { id: "done", label: "Done" },
    ],
    board: { column: "status", title: "title" },
    onMove,
  });

describe("board core", () => {
  it("groups cards by column and moves them, telling onMove the neighbours", async () => {
    const onMove = vi.fn();
    const board = createBoardController(config(onMove));
    await board.load();
    expect(board.getState().columns).toEqual({ todo: ["a", "b", "c"], doing: ["d"], done: [] });
    expect(await board.move("a", "todo", 2)).toBe(true);
    expect(board.getState().columns.todo).toEqual(["b", "c", "a"]);
    await board.move("b", "doing", 0);
    expect(board.getState().columns).toMatchObject({ todo: ["c", "a"], doing: ["b", "d"] });
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ id: "b" }), { column: "doing", index: 0, before: undefined, after: "d" });
    expect(board.getState().announcement?.text).toBe("Moved “Fix login” to Doing, 1 of 2.");
  });

  it("puts a card back and announces why when onMove fails", async () => {
    const board = createBoardController(config(() => ({ error: "Doing is full." })));
    await board.load();
    expect(await board.move("a", "doing", 1)).toBe(false);
    expect(board.getState().columns.todo).toEqual(["a", "b", "c"]);
    expect(board.getState().announcement?.text).toBe("Doing is full.");
    const throwing = createBoardController(config(() => Promise.reject(new Error("offline"))));
    await throwing.load();
    await throwing.move("a", "done", 0);
    expect(throwing.getState().announcement?.text).toBe("Couldn't move “Write docs”. It's back where it was.");
  });
});

describe("<trope-board>", () => {
  beforeAll(() => defineBoardElement());
  afterEach(() => document.body.replaceChildren());

  async function mount(onMove?: BoardConfig<Card>["onMove"]) {
    const el = document.createElement("trope-board") as TropeBoardElement;
    el.config = config(onMove);
    document.body.append(el);
    await vi.waitFor(() => expect(el.querySelectorAll(".trope-board__card")).toHaveLength(4));
    return el;
  }
  const moveButton = (el: HTMLElement, id: string) => el.querySelector<HTMLButtonElement>(`[data-id="${id}"] .trope-board__move`)!;
  const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

  it("draws labelled columns with counts and limits, and cards with headings", async () => {
    const el = await mount();
    expect(el.querySelector(".trope-board")?.getAttribute("aria-label")).toBe("Tropes board");
    const columns = [...el.querySelectorAll<HTMLElement>(".trope-board__column")];
    expect(columns.map((c) => document.getElementById(c.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["To do 3", "Doing 1 of 1", "Done 0"]);
    expect(columns[2]!.querySelector(".trope-board__empty")?.textContent).toBe("No cards");
    expect(el.querySelector("[data-id=a] h3")?.textContent).toBe("Write docs");
    expect(moveButton(el, "a").textContent).toBe("Move Write docs");
  });

  it("follows the menu button pattern", async () => {
    const el = await mount();
    const button = moveButton(el, "b");
    const menu = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(menu.getAttribute("role")).toBe("menu");
    button.click();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const items = [...menu.querySelectorAll<HTMLElement>("[role=menuitem]")];
    expect(items.map((i) => i.textContent)).toEqual(["Move to Doing", "Move to Done", "Move up", "Move down"]);
    expect(document.activeElement).toBe(items[0]);
    key(items[0]!, "ArrowUp");
    expect(document.activeElement).toBe(items[3]);
    key(items[3]!, "Escape");
    expect(menu.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it("moves from the menu, announces it, and keeps focus on the card", async () => {
    const onMove = vi.fn();
    const el = await mount(onMove);
    moveButton(el, "a").click();
    const moveToDone = [...el.querySelectorAll<HTMLElement>("[data-id=a] [role=menuitem]")].find((i) => i.textContent === "Move to Done")!;
    moveToDone.click();
    await vi.waitFor(() => expect(onMove).toHaveBeenCalled());
    expect(el.querySelector("[data-column=done] [data-id=a]")).not.toBeNull();
    expect(el.querySelector(".trope-board__announce")?.textContent).toBe("Moved “Write docs” to Done, 1 of 1.");
    expect(document.activeElement).toBe(moveButton(el, "a"));
  });

  it("marks a column over its limit", async () => {
    const el = await mount();
    await el.controller!.move("a", "doing", 0);
    expect(el.querySelector("[data-column=doing]")?.hasAttribute("data-over-limit")).toBe(true);
  });
});

describe("board agent tools", () => {
  it("adds a move tool that goes through onMove", async () => {
    const onMove = vi.fn();
    const agent = createAgentTools(config(onMove));
    expect(agent.tools.map((t) => t.name)).toEqual(["list_cards", "get_card", "move_card"]);
    expect(await agent.call("move_card", { id: "a", column: "doing", position: 1 })).toEqual({ ok: true, column: "doing", position: 1 });
    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ id: "a" }), { column: "doing", index: 0, before: undefined, after: "d" });
    expect(await agent.call("move_card", { id: "a", column: "nope" })).toEqual({ error: "No column \"nope\". Columns: todo, doing, done." });
    const listed = (await agent.call("list_cards", {})) as { items: object[] };
    expect(listed.items[0]).toEqual({ id: "a", title: "Write docs", status: "todo" });
  });
});
