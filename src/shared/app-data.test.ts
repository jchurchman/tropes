import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineBoard, defineBoardElement, type TropeBoardElement } from "../board";
import { defineListDetail, defineListDetailElement, type TropeListDetailElement } from "../list-detail";
import { createAgentTools, defineTable, defineTableElement, type TropeTableElement } from "../table";

// The app owns the data: it fetches from a slow API, keeps the result in its own state, and passes it
// down as properties. Nothing here reloads through a trope, and every record is frozen, so a trope
// that changed the app's data would throw.

interface Task {
  readonly id: string;
  readonly name: string;
  readonly status: string;
}

const task = (id: string, name: string, status: string): Task => Object.freeze({ id, name, status });
const seed = () => [task("1", "Alpha", "todo"), task("2", "Bravo", "doing"), task("3", "Charlie", "todo"), task("4", "Delta", "done"), task("5", "Echo", "todo")];

/** A server whose answers arrive when the test says so. Each answer is the data as it was when asked. */
function fakeApi(rows: readonly Task[]) {
  let db: readonly Task[] = Object.freeze([...rows]);
  const waiting: { answer: () => void; fail: () => void }[] = [];
  const later = <T>(work: () => T) =>
    new Promise<T>((resolve, reject) => waiting.push({ answer: () => resolve(work()), fail: () => reject(new Error("offline")) }));
  return {
    waiting,
    list() {
      const snapshot = db;
      return later(() => snapshot);
    },
    patch: (id: string, change: Partial<Task>) =>
      later(() => {
        db = Object.freeze(db.map((t) => (t.id === id ? Object.freeze({ ...t, ...change }) : t)));
        return db.find((t) => t.id === id)!;
      }),
  };
}

/** The app's own state, passed to an element on every change, as a framework would. */
function appFor(el: { items?: readonly Task[] | undefined; error?: string | undefined }) {
  let state: { items?: readonly Task[]; error?: string } = {};
  const setState = (change: typeof state) => {
    state = { ...state, ...change };
    el.items = state.items;
    el.error = state.error;
  };
  return { setState, get items() { return state.items; } };
}

const settle = () => new Promise((r) => setTimeout(r, 5));
const collection = {
  name: { singular: "task" },
  id: "id",
  fields: [{ key: "id" }, { key: "name" }, { key: "status" }],
  search: ["name"],
  filters: ["status"],
};
const text = (el: Element, selector: string) => [...el.querySelectorAll(selector)].map((n) => n.textContent);
const key = (target: Element, k: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));

beforeAll(() => {
  defineTableElement();
  defineListDetailElement();
  defineBoardElement();
});
afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, "", "/");
});

describe("table items from the app", () => {
  function mount(extra: object = {}) {
    const el = document.createElement("trope-table") as TropeTableElement;
    el.config = defineTable<Task>({ ...collection, pageSize: 2, rowHref: (id) => `/tasks/${id}`, ...extra });
    document.body.append(el);
    return el;
  }
  const names = (el: Element) => text(el, "tbody th");
  const status = (el: Element) => el.querySelector(".trope-table__status")!.textContent;
  const error = (el: Element) => el.querySelector<HTMLElement>(".trope-table__error")!;

  it("shows loading until items arrive, then the rows", async () => {
    const el = mount();
    const app = appFor(el);
    const api = fakeApi(seed());
    const request = api.list().then((items) => app.setState({ items }));
    await settle();
    expect(status(el)).toBe("Loading tasks…");
    expect(el.querySelector(".trope-table")!.getAttribute("aria-busy")).toBe("true");
    api.waiting[0]!.answer();
    await request;
    expect(names(el)).toEqual(["Alpha", "Bravo"]);
    expect(status(el)).toBe("5 tasks");
    expect(el.querySelector(".trope-table")!.getAttribute("aria-busy")).toBe("false");
  });

  it("shows the app's error alone when there's nothing to show, and above the rows when there is", async () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ error: "Couldn't load tasks." });
    expect(error(el).getAttribute("role")).toBe("alert");
    expect([error(el).textContent, error(el).hidden, status(el)]).toEqual(["Couldn't load tasks.", false, ""]);
    app.setState({ items: seed(), error: undefined });
    expect([error(el).textContent, error(el).hidden]).toEqual(["", true]);
    app.setState({ error: "Couldn't refresh." });
    expect(error(el).textContent).toBe("Couldn't refresh.");
    expect(names(el)).toEqual(["Alpha", "Bravo"]);
  });

  it("keeps search, filters, sort and page when new items arrive", () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    const search = el.querySelector<HTMLInputElement>("input[type=search]")!;
    search.value = "a";
    search.dispatchEvent(new Event("input"));
    el.querySelector<HTMLButtonElement>("th[data-field=name] button")!.click();
    el.querySelector<HTMLButtonElement>("th[data-field=name] button")!.click();
    el.querySelectorAll<HTMLButtonElement>(".trope-table__pager button")[1]!.click();
    expect(names(el)).toEqual(["Bravo", "Alpha"]);
    app.setState({ items: app.items!.map((t) => (t.id === "2" ? task("2", "Banana", "doing") : t)) });
    expect(search.value).toBe("a");
    expect(names(el)).toEqual(["Banana", "Alpha"]);
    expect(el.querySelector("th[data-field=name]")!.getAttribute("aria-sort")).toBe("descending");
    expect(el.querySelector(".trope-table__page")!.textContent).toBe("Page 2 of 2");
  });

  it("keeps them through loading too", () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    el.controller!.setPage(2);
    app.setState({ items: undefined });
    expect([status(el), names(el)]).toEqual(["Loading tasks…", []]);
    app.setState({ items: seed() });
    expect(names(el)).toEqual(["Charlie", "Delta"]);
  });

  it("moves to the last page when there are fewer pages", () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    el.controller!.setPage(3);
    app.setState({ items: seed().slice(0, 3) });
    expect(el.querySelector(".trope-table__page")!.textContent).toBe("Page 2 of 2");
    expect(names(el)).toEqual(["Charlie"]);
  });

  it("offers new filter values, and keeps the chosen one even when no row has it", () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    const select = el.querySelector<HTMLSelectElement>("select")!;
    select.value = "done";
    select.dispatchEvent(new Event("change"));
    expect(names(el)).toEqual(["Delta"]);
    app.setState({ items: [task("1", "Alpha", "todo"), task("9", "Zulu", "blocked")] });
    expect(text(el, "select option")).toEqual(["All", "blocked", "done", "todo"]);
    expect(select.value).toBe("done");
    expect(status(el)).toBe("No tasks match.");
  });

  it("keeps focus on the same row, or on the one that took its place", () => {
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    const focused = () => (document.activeElement as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
    el.querySelector<HTMLElement>("[data-id='2'] a")!.focus();
    app.setState({ items: seed().map((t) => ({ ...t })) });
    expect(focused()).toBe("2");
    app.setState({ items: seed().filter((t) => t.id !== "2") });
    expect(focused()).toBe("3");
    app.setState({ items: [] });
    expect(document.activeElement).toBe(el.querySelector(".trope-table__scroll"));
  });

  it("leaves focus alone when it's elsewhere", () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    const el = mount();
    const app = appFor(el);
    app.setState({ items: seed() });
    outside.focus();
    app.setState({ items: seed() });
    expect(document.activeElement).toBe(outside);
  });

  it("doesn't redraw for the same array", () => {
    const el = mount();
    const items = seed();
    el.items = items;
    const row = el.querySelector("tbody tr");
    el.items = items;
    expect(el.querySelector("tbody tr")).toBe(row);
    expect(el.items).toBe(items);
  });

  it("wins over the config's items, whose late answer is ignored", async () => {
    const api = fakeApi(seed());
    const el = mount({ items: () => api.list() });
    el.items = [task("7", "Mine", "todo")];
    api.waiting[0]!.answer();
    await settle();
    expect(names(el)).toEqual(["Mine"]);
    el.config = { ...el.config! };
    await settle();
    expect(names(el)).toEqual(["Mine"]); // still the app's after the config is set again
  });

  it("ignores a failure from a request that's been replaced", async () => {
    const api = fakeApi(seed());
    const el = mount({ items: () => api.list() });
    el.items = seed();
    api.waiting[0]!.fail();
    await settle();
    expect(status(el)).toBe("5 tasks");
  });

  it('refuses items with filtering "source", where the function has to answer each query', () => {
    const el = mount({ items: () => [], filtering: "source" });
    expect(() => (el.items = seed())).toThrow('filtering: "source"');
  });

  it("asks for items when making agent tools without them", async () => {
    const config = defineTable<Task>(collection);
    expect(() => createAgentTools(config)).toThrow("needs `items`");
    const agent = createAgentTools({ ...config, items: seed });
    expect(await agent.call("list_tasks", {})).toMatchObject({ total: 5 });
  });
});

describe("list-detail items from the app", () => {
  function mount(url = "/", extra: object = {}) {
    history.replaceState(null, "", url);
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    el.config = defineListDetail<Task>({ ...collection, list: { title: "name" }, ...extra });
    document.body.append(el);
    return el;
  }
  const heading = (el: Element) => el.querySelector(".trope-ld__heading")?.textContent;
  const detail = (el: Element) => el.querySelector<HTMLElement>(".trope-ld__detail")!;
  const type = (el: Element, name: string, value: string) => {
    const input = el.querySelector<HTMLInputElement>(`form [name=${name}]`)!;
    input.value = value;
    input.dispatchEvent(new Event("input"));
  };

  it("opened from the URL: says it's loading or failed, then shows the item", () => {
    const el = mount("/?task=2");
    const app = appFor(el);
    expect(detail(el).hidden).toBe(false);
    expect(detail(el).textContent).toContain("Loading tasks…");
    app.setState({ error: "Couldn't load tasks." });
    const error = el.querySelector<HTMLElement>(".trope-ld__error")!;
    expect(error.textContent).toBe("Couldn't load tasks.");
    expect(error.closest("[hidden]")).toBeNull();
    expect(detail(el).textContent).not.toContain("Loading");
    app.setState({ items: seed(), error: undefined });
    expect(heading(el)).toBe("Bravo");
  });

  it("follows the URL when the app navigates", () => {
    const el = mount("/?task=2");
    el.items = seed();
    history.pushState(null, "", "/?task=3");
    dispatchEvent(new PopStateEvent("popstate"));
    expect(heading(el)).toBe("Charlie");
  });

  it("redraws the open item when it changes, keeping focus, and leaves it alone when it doesn't", () => {
    const el = mount("/?task=2", { edit: { onSave: () => {} } });
    const app = appFor(el);
    app.setState({ items: seed() });
    el.querySelector<HTMLElement>(".trope-ld__edit")!.focus();
    app.setState({ items: app.items!.map((t) => (t.id === "2" ? task("2", "Bravo!", "doing") : t)) });
    expect(heading(el)).toBe("Bravo!");
    expect(document.activeElement).toBe(el.querySelector(".trope-ld__edit"));
    const node = el.querySelector(".trope-ld__heading");
    app.setState({ items: app.items!.filter((t) => t.id !== "5") });
    expect(el.querySelector(".trope-ld__heading")).toBe(node);
    app.setState({ items: app.items!.filter((t) => t.id !== "2") });
    expect(detail(el).textContent).toContain("That task doesn't exist.");
  });

  it("keeps focus on the same row in the list", () => {
    const el = mount();
    el.items = seed();
    el.querySelector<HTMLElement>("a[data-id='3']")!.focus();
    el.items = [task("0", "First", "todo"), ...seed()];
    expect((document.activeElement as HTMLElement).dataset.id).toBe("3");
  });

  it("never touches an open edit form, and saves the newest version of the item", async () => {
    const onSave = vi.fn((_task: Task, _values: Record<string, unknown>) => {});
    const el = mount("/?task=2", { edit: { onSave } });
    const app = appFor(el);
    app.setState({ items: seed() });
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    type(el, "name", "Half typed");
    const input = document.activeElement;
    app.setState({ items: app.items!.map((t) => (t.id === "2" ? task("2", "Changed elsewhere", "done") : t)) });
    app.setState({ items: undefined });
    expect(el.querySelector<HTMLInputElement>("form [name=name]")!.value).toBe("Half typed");
    expect(document.activeElement).toBe(input);
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await settle();
    expect(onSave).toHaveBeenCalledWith(task("2", "Changed elsewhere", "done"), expect.objectContaining({ name: "Half typed" }));
  });

  it("shows what the app set during onSave, through a slow API and without changing the old array", async () => {
    const api = fakeApi(seed());
    let app!: ReturnType<typeof appFor>;
    const el = mount("/?task=2", {
      edit: {
        onSave: async (t: Task, values: Partial<Task>) => {
          const saved = await api.patch(t.id, { name: values.name });
          app.setState({ items: app.items!.map((x) => (x.id === saved.id ? saved : x)) });
        },
      },
    });
    app = appFor(el);
    const before = Object.freeze(seed());
    app.setState({ items: before });
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    type(el, "name", "Renamed");
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await settle();
    expect(el.querySelector("form")!.getAttribute("aria-busy")).toBe("true");
    api.waiting[0]!.answer();
    await settle();
    expect(heading(el)).toBe("Renamed");
    expect(el.querySelector(".trope-ld__notice")!.textContent).toBe("Saved.");
    expect(document.activeElement).toBe(el.querySelector(".trope-ld__edit"));
    expect(before[1]!.name).toBe("Bravo");
  });
});

describe("board items from the app", () => {
  function mount(onMove: (t: Task, to: { column: string }) => unknown = () => {}) {
    const el = document.createElement("trope-board") as TropeBoardElement;
    el.config = defineBoard<Task>({
      ...collection,
      title: "Tasks",
      columns: [{ id: "todo", label: "To do" }, { id: "doing", label: "Doing" }, { id: "done", label: "Done" }],
      board: { column: "status", title: "name", meta: ["status"] },
      onMove: onMove as never,
    });
    document.body.append(el);
    return el;
  }
  const columns = (el: TropeBoardElement) => el.controller!.getState().columns;
  const moveButton = (el: Element, id: string) => el.querySelector<HTMLButtonElement>(`[data-id="${id}"] .trope-board__move`)!;
  /** An app that saves moves to the API and only then updates its own state. */
  function savingApp() {
    const api = fakeApi(seed());
    let app!: ReturnType<typeof appFor>;
    const el = mount(async (t, to) => {
      const saved = await api.patch(t.id, { status: to.column });
      app.setState({ items: app.items!.map((x) => (x.id === saved.id ? saved : x)) });
    });
    app = appFor(el);
    app.setState({ items: seed() });
    return { api, app, el };
  }

  it("shows loading and the app's error, then the cards", () => {
    const el = mount();
    const app = appFor(el);
    expect(el.querySelector(".trope-board__status")!.textContent).toBe("Loading tasks…");
    app.setState({ error: "Couldn't load tasks." });
    expect(el.querySelector(".trope-board__error")!.textContent).toBe("Couldn't load tasks.");
    expect(el.querySelector<HTMLElement>(".trope-board__status")!.hidden).toBe(true);
    app.setState({ items: seed(), error: undefined });
    expect(columns(el)).toEqual({ todo: ["1", "3", "5"], doing: ["2"], done: ["4"] });
  });

  it("redraws a card's own fields from the items the app sets after a move", async () => {
    const { api, el } = savingApp();
    const move = el.controller!.move("1", "done", 0);
    expect(el.querySelector("[data-id='1'] .trope-board__card-meta")!.textContent).toBe("todo");
    api.waiting[0]!.answer();
    expect(await move).toBe(true);
    expect(el.querySelector("[data-column=done] [data-id='1'] .trope-board__card-meta")!.textContent).toBe("done");
  });

  it("keeps a card where it was put while its move is saving, and updates everything else", async () => {
    const { api, app, el } = savingApp();
    const move = el.controller!.move("1", "done", 0);
    // A refresh that was asked for before the move: it still has card 1 in "To do".
    app.setState({ items: [...seed().filter((t) => t.id !== "5"), task("6", "Foxtrot", "doing")] });
    expect(columns(el)).toEqual({ todo: ["3"], doing: ["2", "6"], done: ["1", "4"] });
    api.waiting[0]!.answer();
    await move;
    expect(columns(el).done).toContain("1");
  });

  it("leaves a saved move in place until the next items, even if older ones came during the save", async () => {
    let done!: () => void;
    const el = mount(() => new Promise<void>((r) => (done = r)));
    el.items = seed();
    const move = el.controller!.move("1", "done", 1);
    el.items = seed().map((t) => ({ ...t }));
    done();
    await move;
    expect(columns(el).done).toEqual(["4", "1"]);
    el.items = seed().map((t) => ({ ...t }));
    expect(columns(el).todo).toEqual(["1", "3", "5"]); // now the app's word is final
  });

  it("puts a card whose save failed where the newest items have it, or nowhere if it's gone", async () => {
    let fail!: () => void;
    const el = mount(() => new Promise((r) => (fail = () => r({ error: "Not saved." }))));
    el.items = seed();
    let move = el.controller!.move("1", "done", 0);
    el.items = seed().map((t) => (t.id === "1" ? task("1", "Alpha", "doing") : t));
    fail();
    expect(await move).toBe(false);
    expect(columns(el)).toMatchObject({ todo: ["3", "5"], doing: ["1", "2"], done: ["4"] });
    move = el.controller!.move("3", "done", 0);
    const said = el.controller!.getState().announcement;
    el.items = seed().filter((t) => t.id !== "3");
    fail();
    expect(await move).toBe(false);
    expect(Object.values(columns(el)).flat()).not.toContain("3");
    expect(el.controller!.getState().announcement).toEqual(said);
  });

  it("keeps focus on the same card, and doesn't pull it back to a card moved earlier", async () => {
    let fail!: () => void;
    const el = mount(() => new Promise((r) => (fail = () => r({ error: "Not saved." }))));
    el.items = seed();
    moveButton(el, "1").click();
    [...el.querySelectorAll<HTMLElement>("[data-id='1'] [role=menuitem]")].find((i) => i.textContent === "Move to Done")!.click();
    expect(document.activeElement).toBe(moveButton(el, "1"));
    moveButton(el, "2").focus();
    fail();
    await settle();
    expect(document.activeElement).toBe(moveButton(el, "2"));
    el.items = seed().map((t) => ({ ...t }));
    expect(document.activeElement).toBe(moveButton(el, "2"));
  });

  it("waits for an open Move menu to close before redrawing", async () => {
    const el = mount();
    el.items = seed();
    moveButton(el, "3").click();
    const item = document.activeElement!;
    el.items = seed().filter((t) => t.id !== "1");
    expect(document.activeElement).toBe(item);
    expect(el.querySelector("[data-id='1']")).not.toBeNull();
    key(item, "Escape");
    await vi.waitFor(() => expect(el.querySelector("[data-id='1']")).toBeNull());
    expect(document.activeElement).toBe(moveButton(el, "3"));
  });

  it("acts on the newest order when a menu item is picked after items changed", async () => {
    const el = mount();
    el.items = seed(); // To do: 1, 3, 5
    moveButton(el, "5").click();
    el.items = [task("9", "New", "todo"), ...seed()]; // To do: 9, 1, 3, 5
    [...el.querySelectorAll<HTMLElement>("[data-id='5'] [role=menuitem]")].find((i) => i.textContent === "Move up")!.click();
    await settle();
    expect(columns(el).todo).toEqual(["9", "1", "5", "3"]);
  });

  it("waits for a drag to end, and drops next to the card it was dropped by", async () => {
    const el = mount();
    el.items = seed();
    const card = el.querySelector("[data-id='2']")!;
    const drag = (target: Element, type: string, clientY = 0) => target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientY }));
    drag(card, "dragstart");
    el.items = [task("9", "New", "todo"), ...seed()];
    expect(el.querySelector("[data-id='9']")).toBeNull();
    expect(card.isConnected).toBe(true);
    drag(el.querySelector("[data-column=todo]")!, "drop", 10_000); // below the last card, 5
    drag(card, "dragend");
    await settle();
    expect(columns(el).todo).toEqual(["9", "1", "3", "5", "2"]);
    expect(el.querySelector("[data-column=todo] [data-id='9']")).not.toBeNull();
  });
});
