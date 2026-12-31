import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineBoard, defineBoardElement, type TropeBoardElement } from "../board";
import { defineListDetail, defineListDetailElement, type TropeListDetailElement } from "../list-detail";
import { defineTable, defineTableElement, type TableConfig, type TableQuery, type TropeTableElement } from "../table";

interface Item {
  id: string;
  name: string;
  room: string;
  value: number;
}
const items: Item[] = ["Kettle,Kitchen,30", "Toaster,Kitchen,20", "Lamp,Office,45", "Router,Office,80", "Drill,Garage,90"].map((line, i) => {
  const [name, room, value] = line.split(",") as [string, string, string];
  return { id: String(i), name, room, value: Number(value) };
});
const collection = {
  name: { singular: "item" },
  id: "id" as const,
  fields: [{ key: "id" as const }, { key: "name" as const }, { key: "room" as const }, { key: "value" as const, type: "number" as const }],
  search: ["name" as const],
  filters: ["room" as const],
};

beforeAll(() => (defineTableElement(), defineBoardElement(), defineListDetailElement()));
afterEach(() => document.body.replaceChildren());

function table(extra: Partial<TableConfig<Item>> = {}, props: Partial<TropeTableElement> = {}) {
  const config = defineTable<Item>({ ...collection, columns: ["name", "value"], sort: { key: "name" }, pageSize: 2, ...extra });
  const el = Object.assign(document.createElement("trope-table") as TropeTableElement, { config, items, ...props });
  document.body.append(el);
  return el;
}
const rows = (el: Element) => [...el.querySelectorAll("tbody th")].map((th) => th.textContent);
const box = (el: Element) => el.querySelector<HTMLInputElement>("input[type=search]")!;
const select = (el: Element) => el.querySelector("select")!;
const sortBy = (el: Element, label: string) => [...el.querySelectorAll<HTMLElement>("thead button")].find((b) => b.textContent!.startsWith(label))!.click();
const next = (el: Element) => el.querySelector<HTMLButtonElement>(".trope-table__pager button:last-of-type")!.click();
function type(el: Element, text: string) {
  box(el).value = text;
  box(el).dispatchEvent(new Event("input", { bubbles: true }));
}
function choose(el: Element, value: string) {
  select(el).value = value;
  select(el).dispatchEvent(new Event("change", { bubbles: true }));
}

describe("a table whose query the app holds", () => {
  it("only reports a change, and shows it when the app sets it", () => {
    const onQuery = vi.fn();
    const el = table({ onQuery });
    sortBy(el, "Value");
    expect(onQuery).toHaveBeenLastCalledWith({ text: "", filters: {}, sort: { key: "value", direction: "asc" }, page: 1 });
    expect(rows(el)).toEqual(["Drill", "Kettle"]);
    el.query = onQuery.mock.lastCall![0];
    expect(rows(el)).toEqual(["Toaster", "Kettle"]);
    next(el);
    expect(rows(el)).toEqual(["Toaster", "Kettle"]);
    el.query = onQuery.mock.lastCall![0];
    expect(rows(el)).toEqual(["Lamp", "Router"]);
  });

  it("starts as it was left, even before the items arrive", () => {
    const el = table({ onQuery: () => {} }, { items: undefined, query: { text: "er", filters: { room: "Kitchen" }, sort: { key: "value" }, page: 1 } });
    expect(box(el).value).toBe("er");
    expect(select(el).value).toBe("Kitchen");
    el.items = items;
    expect(rows(el)).toEqual(["Toaster"]);
    expect(select(el).value).toBe("Kitchen");
    const paged = table({ onQuery: () => {} }, { items: undefined, query: { page: 3 } });
    paged.items = items;
    expect(rows(paged)).toEqual(["Toaster"]);
  });

  it("follows Back while it stays on the page, controls included", () => {
    const el = table({ onQuery: (query) => (el.query = query) });
    type(el, "er");
    choose(el, "Office");
    expect(rows(el)).toEqual(["Router"]);
    el.query = { text: "er" };
    expect(rows(el)).toEqual(["Router", "Toaster"]);
    expect(select(el).value).toBe("");
    el.query = undefined;
    expect(box(el).value).toBe("");
    expect(rows(el)).toEqual(["Drill", "Kettle"]);
  });

  it("never overwrites newer typing with a late answer, and keeps changes made meanwhile", () => {
    const reported: TableQuery[] = [];
    const el = table({ onQuery: (query) => void reported.push(query) });
    type(el, "e");
    type(el, "er ");
    choose(el, "Office"); // the app hasn't answered yet, but this still includes the text
    expect(reported.at(-1)).toMatchObject({ text: "er ", filters: { room: "Office" } });
    el.query = reported[0];
    expect(box(el).value).toBe("er ");
    expect(select(el).value).toBe("Office");
    el.query = { ...reported[2], text: "er" }; // trimmed on its way through a URL
    expect(box(el).value).toBe("er ");
    expect(rows(el)).toEqual(["Router"]);
    // Everything's answered, so an earlier query is now Back, not a late answer.
    el.query = reported[0];
    expect(box(el).value).toBe("e");
    expect(select(el).value).toBe("");
  });

  it("isn't confused by a change that was undone before the app answered", () => {
    const reported: TableQuery[] = [];
    const el = table({ onQuery: (query) => void reported.push(query) });
    choose(el, "Office");
    choose(el, "");
    el.query = {};
    el.query = reported[0];
    expect(select(el).value).toBe("Office");
  });

  it("ignores what it doesn't know, since a URL can say anything", () => {
    const el = table({}, { query: { filters: { nope: "x", value: "30" }, sort: { key: "nope" }, page: NaN } });
    expect(rows(el)).toEqual(["Drill", "Kettle"]);
    el.query = { page: 99 };
    expect(rows(el)).toEqual(["Toaster"]);
  });

  it("asks a source once at the start, with the query, and not again for another page", async () => {
    vi.useFakeTimers();
    const source = vi.fn(async () => items);
    const el = table({ filtering: "source", items: source, onQuery: (query) => (el.query = query) }, { items: undefined, query: { text: "er" } });
    await vi.advanceTimersByTimeAsync(500);
    expect(source.mock.calls).toEqual([[{ text: "er", filters: {}, sort: { key: "name" } }]]);
    next(el);
    await vi.advanceTimersByTimeAsync(500);
    expect(source).toHaveBeenCalledTimes(1);
    type(el, "err");
    await vi.advanceTimersByTimeAsync(500);
    expect(source).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });
});

describe("a table that keeps its own query", () => {
  it("starts from `query` and isn't reset by the same one again", () => {
    const el = table({}, { query: { sort: { key: "value", direction: "desc" } } });
    expect(rows(el)).toEqual(["Drill", "Router"]);
    type(el, "la");
    el.query = { sort: { key: "value", direction: "desc" } }; // a re-render
    expect(rows(el)).toEqual(["Lamp"]);
    expect(box(el).value).toBe("la");
  });
});

describe("board and list-detail", () => {
  it("hold their search and filters the same way", () => {
    const seen: unknown[] = [];
    const onQuery = (query: unknown) => void seen.push(query);
    const board = Object.assign(document.createElement("trope-board") as TropeBoardElement, {
      config: defineBoard<Item>({ ...collection, title: "Items", columns: [{ id: "Kitchen", label: "K" }, { id: "Office", label: "O" }], board: { column: "room", title: "name" }, onMove: () => {}, onQuery }),
      items: items.slice(0, 4),
    });
    const list = Object.assign(document.createElement("trope-list-detail") as TropeListDetailElement, {
      config: defineListDetail<Item>({ ...collection, list: { title: "name" }, itemHref: () => "/", onQuery }),
      items: items.slice(0, 4),
    });
    for (const [el, shown] of [[board, ".trope-board__card"], [list, ".trope-ld__row"]] as const) {
      document.body.append(el);
      type(el, "er");
      expect(seen.pop()).toEqual({ text: "er", filters: {} });
      expect(el.querySelectorAll(shown)).toHaveLength(4);
      el.query = { text: "er", filters: { room: "Office" } };
      expect(el.querySelectorAll(shown)).toHaveLength(1);
      expect(box(el).value).toBe("er");
      expect(select(el).value).toBe("Office");
    }
  });
});
