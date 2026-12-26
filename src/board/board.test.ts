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

describe("moves that overlap", () => {
  /** onMove calls that settle when the test says so, in call order. */
  async function setup() {
    const saves: { ok: () => void; fail: () => void }[] = [];
    const board = createBoardController(
      config(() => new Promise((resolve) => saves.push({ ok: () => resolve(), fail: () => resolve({ error: "Not saved." }) }))),
    );
    await board.load();
    return { board, saves, columns: () => board.getState().columns };
  }

  it("puts back only the card whose save failed", async () => {
    const { board, saves, columns } = await setup();
    const a = board.move("a", "done", 0);
    const b = board.move("b", "done", 1);
    saves[1]!.ok();
    expect(await b).toBe(true);
    saves[0]!.fail();
    expect(await a).toBe(false);
    expect(columns()).toEqual({ todo: ["a", "c"], doing: ["d"], done: ["b"] });
  });

  it("puts a card back next to its old neighbours after others have moved", async () => {
    const { board, saves, columns } = await setup();
    const b = board.move("b", "done", 0);
    const c = board.move("c", "todo", 0); // todo is now c, a
    saves[1]!.ok();
    await c;
    saves[0]!.fail();
    await b;
    expect(columns().todo).toEqual(["c", "a", "b"]);
  });

  it("restores the original order when several moves fail, whichever fails first", async () => {
    for (const order of [[0, 1], [1, 0]] as const) {
      const { board, saves, columns } = await setup();
      const moves = [board.move("b", "done", 0), board.move("a", "done", 0)];
      for (const i of order) {
        saves[i]!.fail();
        await moves[i];
      }
      expect(columns()).toEqual({ todo: ["a", "b", "c"], doing: ["d"], done: [] });
    }
  });

  it("keeps a card where a later move put it when an earlier one fails", async () => {
    const { board, saves, columns } = await setup();
    const first = board.move("a", "doing", 0);
    const second = board.move("a", "done", 0);
    const said = board.getState().announcement;
    saves[0]!.fail();
    expect(await first).toBe(false);
    expect(columns()).toEqual({ todo: ["b", "c"], doing: ["d"], done: ["a"] });
    expect(board.getState().announcement).toEqual(said); // nothing on screen changed
    saves[1]!.ok();
    expect(await second).toBe(true);
    expect(columns().done).toEqual(["a"]);
  });

  it("goes back past a failed move to the last place that was saved", async () => {
    for (const order of [[0, 1], [1, 0]] as const) {
      const { board, saves, columns } = await setup();
      const moves = [board.move("a", "doing", 0), board.move("a", "done", 0)];
      for (const i of order) {
        saves[i]!.fail();
        await moves[i];
      }
      expect(columns()).toEqual({ todo: ["a", "b", "c"], doing: ["d"], done: [] });
    }
    const { board, saves, columns } = await setup();
    const moves = [board.move("a", "doing", 0), board.move("a", "done", 0)];
    saves[0]!.ok();
    await moves[0];
    saves[1]!.fail();
    await moves[1];
    expect(columns()).toEqual({ todo: ["b", "c"], doing: ["a", "d"], done: [] });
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

  it("keeps hidden text inside the columns, so it can't widen the page past their scroll container", async () => {
    const el = await mount();
    const columns = el.querySelector(".trope-board__columns")!;
    const absolute = [...columns.querySelectorAll<HTMLElement>("*")].filter((n) => n.style.position === "absolute");
    expect(absolute).toHaveLength(4); // one per Move button
    for (const node of absolute) {
      const positioned = node.parentElement!.closest<HTMLElement>('[style*="position"]');
      expect(positioned && columns.contains(positioned)).toBe(true);
    }
  });

  it("wraps each meta value, and draws titles with the field's render", async () => {
    const el = document.createElement("trope-board") as TropeBoardElement;
    el.config = {
      ...config(),
      fields: [
        { key: "id" },
        { key: "title", render: (v) => Object.assign(document.createElement("em"), { textContent: `${v}!` }) },
        { key: "status" },
      ],
      board: { column: "status", title: "title", meta: ["id", "status"] },
      cardHref: (id) => `/cards/${id}`,
    };
    document.body.append(el);
    await vi.waitFor(() => expect(el.querySelectorAll(".trope-board__card")).toHaveLength(4));
    const meta = [...el.querySelectorAll<HTMLElement>("[data-id=a] .trope-board__card-meta > *")];
    expect(meta.map((m) => [m.dataset.field, m.textContent])).toEqual([["id", "a"], ["status", "todo"]]);
    expect(el.querySelector("[data-id=a] h3 a > em")?.textContent).toBe("Write docs!");
    expect(moveButton(el, "a").textContent).toBe("Move Write docs");
  });

  describe("the menu's place", () => {
    const box = (left: number, top: number, width: number, height: number) => new DOMRect(left, top, width, height);
    async function openAt(button: DOMRect, height: number) {
      const el = await mount();
      const move = moveButton(el, "a");
      const menu = document.getElementById(move.getAttribute("aria-controls")!)!;
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(400);
      vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
      vi.spyOn(menu, "offsetWidth", "get").mockReturnValue(150);
      vi.spyOn(menu, "scrollHeight", "get").mockReturnValue(height);
      const at = vi.spyOn(move, "getBoundingClientRect").mockReturnValue(button);
      move.click();
      return { menu, at };
    }
    afterEach(() => vi.restoreAllMocks());

    it("is a popover under the button, which follows it when the page scrolls", async () => {
      const { menu, at } = await openAt(box(20, 100, 50, 30), 200);
      expect(menu.getAttribute("popover")).toBe("manual");
      expect([menu.style.position, menu.style.top, menu.style.left]).toEqual(["fixed", "130px", "20px"]);
      at.mockReturnValue(box(20, 60, 50, 30));
      window.dispatchEvent(new Event("scroll"));
      expect(menu.style.top).toBe("90px");
    });

    it("opens above when there's no room below, and stays inside the sides", async () => {
      const { menu } = await openAt(box(380, 500, 50, 30), 200);
      expect([menu.style.top, menu.style.left]).toEqual(["300px", "250px"]);
    });

    it("scrolls inside when it's taller than the room on either side", async () => {
      const { menu } = await openAt(box(20, 200, 50, 30), 900);
      expect([menu.style.top, menu.style.maxHeight]).toEqual(["230px", "370px"]);
    });
  });

  it("marks a column over its limit", async () => {
    const el = await mount();
    await el.controller!.move("a", "doing", 0);
    expect(el.querySelector("[data-column=doing]")?.hasAttribute("data-over-limit")).toBe(true);
  });
});

describe("searching and filtering", () => {
  interface Task extends Card {
    owner: string;
  }
  const tasks: Task[] = [
    { id: "a", title: "Write docs", status: "todo", owner: "Ana" },
    { id: "b", title: "Fix login", status: "todo", owner: "Ben" },
    { id: "c", title: "Ship tabs", status: "todo", owner: "Ana" },
    { id: "d", title: "Test tabs", status: "todo", owner: "Ben" },
    { id: "e", title: "Review form", status: "doing", owner: "Ben" },
  ];
  const taskBoard = (extra: Partial<BoardConfig<Task>> = {}) =>
    defineBoard<Task>({
      name: { singular: "card" },
      title: "Tasks",
      items: tasks,
      id: "id",
      fields: [{ key: "id" }, { key: "title" }, { key: "status" }, { key: "owner" }],
      columns: [
        { id: "todo", label: "To do", limit: 5 },
        { id: "doing", label: "Doing" },
        { id: "done", label: "Done" },
      ],
      board: { column: "status", title: "title" },
      search: ["title"],
      filters: ["owner"],
      onMove: () => {},
      ...extra,
    });
  beforeAll(() => defineBoardElement());
  afterEach(() => document.body.replaceChildren());

  async function mount(extra?: Partial<BoardConfig<Task>>) {
    const el = document.createElement("trope-board") as TropeBoardElement;
    el.config = taskBoard(extra);
    document.body.append(el);
    await vi.waitFor(() => expect(el.controller?.getState().status).toBe("ready"));
    return el;
  }
  const shown = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>(".trope-board__card")].map((c) => c.dataset.id);
  const filter = (el: HTMLElement, owner: string) => {
    const select = el.querySelector("select")!;
    select.value = owner;
    select.dispatchEvent(new Event("change"));
  };
  const pick = (el: HTMLElement, id: string, label: string) => {
    el.querySelector<HTMLElement>(`[data-id="${id}"] .trope-board__move`)!.click();
    [...el.querySelectorAll<HTMLElement>(`[data-id="${id}"] [role=menuitem]`)].find((i) => i.textContent === label)!.click();
  };
  const menuOf = (el: HTMLElement, id: string) => [...el.querySelectorAll(`[data-id="${id}"] [role=menuitem]`)].map((i) => i.textContent);
  const heading = (el: HTMLElement, column: string) => el.querySelector(`[data-column=${column}] h2`)?.textContent;

  it("hides cards that don't match, without touching the columns", async () => {
    const board = createBoardController(taskBoard());
    await board.load();
    const { columns } = board.getState();
    expect(board.visible("todo")).toEqual(["a", "b", "c", "d"]);
    board.setText("tabs");
    expect(board.visible("todo")).toEqual(["c", "d"]);
    board.setFilter("owner", "Ben");
    expect(board.visible("todo")).toEqual(["d"]);
    expect(board.visible("doing")).toEqual([]);
    expect(board.getState().columns).toEqual(columns);
    expect(board.options("owner")).toEqual(["Ana", "Ben"]);
    expect(() => board.setFilter("nope", "x")).toThrow("nope");
  });

  it("draws labelled controls, and none unless asked", async () => {
    const el = await mount();
    const search = el.querySelector<HTMLInputElement>("[role=search] input")!;
    expect(el.querySelector(`label[for="${search.id}"]`)?.textContent).toBe("Search cards");
    expect([...el.querySelectorAll("select option")].map((o) => o.textContent)).toEqual(["All", "Ana", "Ben"]);
    search.value = "docs";
    search.dispatchEvent(new Event("input"));
    expect(shown(el)).toEqual(["a"]);
    expect((await mount({ search: undefined, filters: undefined })).querySelector("[role=search]")).toBeNull();
  });

  it("counts every card in the heading, says how many match, and tells no matches from no cards", async () => {
    const el = await mount();
    const results = el.querySelector(".trope-board__results")!;
    expect(results.getAttribute("role")).toBe("status");
    expect(results.textContent).toBe("");
    filter(el, "Ana");
    expect(heading(el, "todo")).toBe("To do 2 shown, 4 of 5");
    expect(heading(el, "doing")).toBe("Doing 0 shown, 1 in all");
    expect(el.querySelector("[data-column=doing] .trope-board__empty")?.textContent).toBe("No matching cards");
    expect(el.querySelector("[data-column=done] .trope-board__empty")?.textContent).toBe("No cards");
    expect(results.textContent).toBe("2 cards match.");
    filter(el, "");
    expect(heading(el, "todo")).toBe("To do 4 of 5");
    expect(results.textContent).toBe("");
  });

  it("moves past the next visible card, and tells onMove the real neighbours", async () => {
    const onMove = vi.fn();
    const el = await mount({ onMove });
    filter(el, "Ana"); // a and c, with b between them hidden and d hidden below
    pick(el, "a", "Move down");
    expect(el.controller!.getState().columns.todo).toEqual(["b", "c", "a", "d"]);
    expect(onMove).toHaveBeenLastCalledWith(expect.objectContaining({ id: "a" }), { column: "todo", index: 2, before: "c", after: "d" });
    pick(el, "a", "Move up");
    expect(el.controller!.getState().columns.todo).toEqual(["b", "a", "c", "d"]);
    pick(el, "c", "Move to bottom");
    expect(el.controller!.getState().columns.todo).toEqual(["b", "a", "d", "c"]);
    expect(shown(el)).toEqual(["a", "c"]);
  });

  it("does nothing when a card is dropped back in its place, whatever is hidden above it", async () => {
    const onMove = vi.fn();
    const el = await mount({ onMove });
    filter(el, "Ana"); // a and c, with b hidden between them
    const card = el.querySelector("[data-id=c]")!;
    card.dispatchEvent(new Event("dragstart", { bubbles: true }));
    card.closest("section")!.dispatchEvent(Object.assign(new Event("drop", { bubbles: true, cancelable: true }), { clientY: 0 }));
    expect(onMove).not.toHaveBeenCalled();
    expect(el.controller!.getState().columns.todo).toEqual(["a", "b", "c", "d"]);
  });

  it("offers only the moves that would change something", async () => {
    const el = await mount();
    const across = ["Move to Doing", "Move to Done"];
    filter(el, "Ana");
    expect(menuOf(el, "a")).toEqual([...across, "Move down", "Move to bottom"]);
    expect(menuOf(el, "c")).toEqual([...across, "Move up", "Move to bottom"]);
    filter(el, "Ben");
    expect(menuOf(el, "b")).toEqual([...across, "Move down", "Move to top"]);
  });

  it("refuses to filter when only the matches would be loaded", () => {
    expect(() => createBoardController(taskBoard({ filtering: "source" }))).toThrow("every card");
    expect(() => createBoardController(taskBoard({ filtering: "source", search: undefined, filters: undefined }))).not.toThrow();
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
