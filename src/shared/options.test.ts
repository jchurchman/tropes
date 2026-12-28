import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgentTools as boardTools, defineBoard, defineBoardElement, type BoardConfig, type TropeBoardElement } from "../board";
import { defineDetail, defineDetailElement, type TropeDetailElement } from "../detail";
import { filterValues, searchItems, type CollectionConfig } from "../query";
import { createAgentTools, defineTable, defineTableElement, type TropeTableElement } from "../table";

// One field holds the stored value, its label and its order, and every trope uses all three.

interface Batch {
  id: string;
  name: string;
  stage?: string;
  hops?: string[];
  rating?: number;
}

const stages = [
  { value: "planned", label: "Planned" },
  { value: "fermenting", label: "Fermenting" },
  { value: "ready", label: "Drink up" },
] as const;

const batches: Batch[] = [
  { id: "1", name: "Stout", stage: "ready", hops: ["citra", "saaz"], rating: 2 },
  { id: "2", name: "Mild", stage: "brewing", hops: [] },
  { id: "3", name: "Pale", stage: "planned", hops: ["citra", "Home, grown"] },
  { id: "4", name: "Lager", stage: "fermenting" },
  { id: "5", name: "Cider" },
];

const collection: CollectionConfig<Batch> = {
  name: { singular: "batch", plural: "batches" },
  id: "id",
  fields: [
    { key: "id" },
    { key: "name" },
    { key: "stage", options: stages },
    { key: "hops", type: "tags" as const, options: [{ value: "saaz", label: "Saaz" }, { value: "citra", label: "Citra" }] },
    { key: "rating", type: "number" as const, options: [{ value: "1", label: "Poor" }, { value: "2", label: "Good" }] },
  ],
  search: ["name", "stage"],
  filters: ["stage"],
};
const names = (items: Batch[]) => items.map((b) => b.name);

beforeAll(() => {
  defineTableElement();
  defineDetailElement();
  defineBoardElement();
});
afterEach(() => document.body.replaceChildren());

describe("querying a field with options", () => {
  it("sorts in the options' order, then unlisted values, then empty ones", () => {
    expect(names(searchItems(collection, batches, { sort: { key: "stage" } }))).toEqual(["Pale", "Lager", "Stout", "Mild", "Cider"]);
  });

  it("searches labels as well as stored values", () => {
    expect(names(searchItems(collection, batches, { text: "drink" }))).toEqual(["Stout"]);
    expect(names(searchItems(collection, batches, { text: "ready" }))).toEqual(["Stout"]);
  });

  it("filters by stored value, and offers every option in order, then unlisted values", () => {
    expect(names(searchItems(collection, batches, { filters: { stage: "ready" } }))).toEqual(["Stout"]);
    expect(filterValues(collection, "stage", [])).toEqual(["planned", "fermenting", "ready"]);
    expect(filterValues(collection, "stage", batches)).toEqual(["planned", "fermenting", "ready", "brewing"]);
  });

  it("takes plain strings", () => {
    const plain = { ...collection, fields: [{ key: "id" }, { key: "name" }, { key: "stage", options: ["ready", "planned"] }] };
    expect(filterValues(plain, "stage", [])).toEqual(["ready", "planned"]);
  });
});

describe("a table with options", () => {
  function mount(items: Batch[], fields: object[] = collection.fields) {
    const el = document.createElement("trope-table") as TropeTableElement;
    el.config = defineTable<Batch>({ ...collection, fields: fields as never, columns: ["name", "stage", "hops", "rating"] });
    el.items = items;
    document.body.append(el);
    return el;
  }
  const cells = (el: Element, column: number) => [...el.querySelectorAll(`tbody tr > :nth-child(${column})`)].map((c) => c.textContent);
  const choices = (el: Element) => [...el.querySelectorAll<HTMLOptionElement>("select option")].map((o) => [o.value, o.textContent]);

  it("shows labels, and stored values that aren't listed as they are", () => {
    const el = mount(batches);
    expect(cells(el, 2)).toEqual(["Drink up", "brewing", "Planned", "Fermenting", ""]);
    expect([...el.querySelectorAll("tbody tr:first-child li")].map((li) => li.textContent)).toEqual(["Citra", "Saaz"]);
    expect(cells(el, 4)[0]).toBe("Good");
  });

  it("lets render win, and gives it the stored value", () => {
    const el = mount(batches, collection.fields.map((f) => (f.key === "stage" ? { ...f, render: (v: unknown) => `<${v}>` } : f)));
    expect(cells(el, 2)[0]).toBe("<ready>");
  });

  it("lists labels in the filter in order, and keeps a chosen value no item has at the end", () => {
    const el = mount(batches);
    expect(choices(el)).toEqual([["", "All"], ["planned", "Planned"], ["fermenting", "Fermenting"], ["ready", "Drink up"], ["brewing", "brewing"]]);
    const select = el.querySelector("select")!;
    select.value = "brewing";
    select.dispatchEvent(new Event("change"));
    expect(cells(el, 1)).toEqual(["Mild"]);
    el.items = batches.filter((b) => b.stage !== "brewing");
    expect(choices(el).at(-1)).toEqual(["brewing", "brewing"]);
    expect(el.querySelector("select")!.value).toBe("brewing");
  });
});

describe("editing a field with options", () => {
  async function save(item: Batch, change?: (form: HTMLFormElement) => void) {
    const onSave = vi.fn((_b: Batch, _v: Record<string, unknown>) => {});
    const el = document.createElement("trope-detail") as TropeDetailElement;
    el.config = defineDetail<Batch>({ ...collection, title: "name", edit: { onSave } });
    el.item = item;
    document.body.append(el);
    el.querySelector<HTMLButtonElement>(".trope-detail__edit")!.click();
    const form = el.querySelector("form")!;
    change?.(form);
    form.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await vi.waitFor(() => expect(onSave).toHaveBeenCalled());
    return { form, values: onSave.mock.calls[0]![1] };
  }
  const labels = (select: HTMLSelectElement) => [...select.options].slice(1).map((o) => o.textContent);

  it("uses a select, checkboxes for tags, and keeps numbers numbers", async () => {
    const { form, values } = await save(batches[0]!);
    expect(labels(form.querySelector("select[name=stage]")!)).toEqual(["Planned", "Fermenting", "Drink up"]);
    expect(form.querySelectorAll("input[type=checkbox]")).toHaveLength(2);
    expect(values).toMatchObject({ stage: "ready", hops: ["citra", "saaz"], rating: 2 });
  });

  it("saves untouched values as they were, even ones that aren't listed", async () => {
    expect((await save(batches[1]!)).values).toMatchObject({ stage: "brewing", hops: [], rating: undefined });
    expect((await save(batches[2]!)).values).toMatchObject({ hops: ["citra", "Home, grown"] });
  });
});

describe("agents and options", () => {
  it("lists the stored values as an enum, with labels in the description", async () => {
    const agent = createAgentTools(defineTable<Batch>({ ...collection, items: batches }));
    const item = agent.itemSchema.properties as Record<string, Record<string, unknown>>;
    expect(item.stage).toMatchObject({ type: "string", enum: ["planned", "fermenting", "ready"] });
    expect(item.stage!.description).toContain("ready: Drink up");
    expect(item.hops).toMatchObject({ type: "array", items: { type: "string", enum: ["saaz", "citra"] } });
    expect(item.rating).toMatchObject({ type: "number", enum: [1, 2] });
    const filters = agent.tools[0]!.inputSchema.properties as Record<string, Record<string, unknown>>;
    expect(filters.stage).toMatchObject({ enum: ["planned", "fermenting", "ready"] });
    const result = (await agent.call("list_batches", { stage: "ready" })) as { items: Batch[] };
    expect(result.items[0]!.stage).toBe("ready");
  });
});

describe("a board whose column field has options", () => {
  const board: BoardConfig<Batch> = { ...collection, title: "Batches", board: { column: "stage", title: "name" }, onMove: () => {} };
  function mount(config: BoardConfig<Batch>) {
    const el = document.createElement("trope-board") as TropeBoardElement;
    el.config = defineBoard(config);
    el.items = batches;
    document.body.append(el);
    return el;
  }

  it("makes a column per option, in order", () => {
    const el = mount(board);
    expect(Object.keys(el.controller!.getState().columns)).toEqual(["planned", "fermenting", "ready"]);
    for (const label of ["Planned", "Fermenting", "Drink up"]) expect(el.textContent).toContain(label);
    expect(el.controller!.columnOf("4")).toBe("fermenting");
    const move = boardTools({ ...board, items: batches }).tools.at(-1)!;
    expect(move.inputSchema.properties).toMatchObject({ column: { enum: ["planned", "fermenting", "ready"] } });
  });

  it("uses `columns` when given, and says what's missing when there's neither", () => {
    expect(Object.keys(mount({ ...board, columns: [{ id: "ready", label: "Ready", limit: 2 }] }).controller!.getState().columns)).toEqual(["ready"]);
    expect(() => boardTools({ ...board, items: batches, fields: [{ key: "id" }, { key: "name" }, { key: "stage" }], search: [], filters: [] })).toThrow('needs `columns`, or `options` on the "stage" field');
  });
});
