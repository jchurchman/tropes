import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgentTools, createTableController, defineTable, defineTableElement, type TropeTableElement } from ".";

const ships = [
  { id: "x", name: "X-wing", size: "Small", points: 4 },
  { id: "y", name: "Y-wing", size: "Small", points: 3 },
  { id: "f", name: "Falcon", size: "Large", points: 8 },
  { id: "a", name: "A-wing", size: "Small", points: 3 },
  { id: "b", name: "B-wing", size: "Small", points: 5 },
];

const config = defineTable({
  name: { singular: "ship" },
  items: ships,
  id: "id",
  fields: [{ key: "id" }, { key: "name" }, { key: "size" }, { key: "points", type: "number" }],
  search: ["name"],
  filters: ["size"],
  sortable: ["name", "points"],
  sort: { key: "name" },
  pageSize: 2,
  rowHref: (id) => `/ships?ship=${id}`,
});

const names = (rows: { name: string }[]) => rows.map((r) => r.name);

describe("table controller", () => {
  it("sorts, flips direction, and ignores unsortable columns", async () => {
    const c = createTableController(config);
    await c.load();
    expect(names(c.rows())).toEqual(["A-wing", "B-wing", "Falcon", "X-wing", "Y-wing"]);
    c.toggleSort("name");
    expect(names(c.rows())[0]).toBe("Y-wing");
    c.toggleSort("points");
    expect(c.getState().sort).toEqual({ key: "points", direction: "asc" });
    c.toggleSort("size");
    expect(c.getState().sort?.key).toBe("points");
  });

  it("pages, clamps, and returns to page 1 when the rows change", async () => {
    const c = createTableController(config);
    await c.load();
    expect(c.pageCount()).toBe(3);
    c.setPage(3);
    expect(names(c.pageRows())).toEqual(["Y-wing"]);
    c.setPage(9);
    expect(c.getState().page).toBe(3);
    c.setFilter("size", "Small");
    expect(c.getState().page).toBe(1);
    expect(c.pageCount()).toBe(2);
  });

  it("rejects a row header that isn't a column", () => {
    expect(() => createTableController({ ...config, columns: ["size"], rowHeader: "name" })).toThrow(
      'rowHeader "name" is not one of the columns',
    );
  });
});

describe("<trope-table>", () => {
  beforeAll(() => defineTableElement());
  afterEach(() => document.body.replaceChildren());

  async function mount() {
    const el = document.createElement("trope-table") as TropeTableElement;
    el.config = config;
    document.body.append(el);
    await vi.waitFor(() => expect(el.controller?.getState().status).toBe("ready"));
    return el;
  }

  it("names each cell's field and its type", async () => {
    const el = document.createElement("trope-table") as TropeTableElement;
    el.config = config;
    document.body.append(el);
    await vi.waitFor(() => expect(el.querySelectorAll("tbody tr")).toHaveLength(2));
    for (const row of el.querySelectorAll("tr")) {
      const cells = [...row.children] as HTMLElement[];
      expect(cells.map((c) => [c.dataset.field, c.dataset.type])).toEqual([["name", "text"], ["size", "text"], ["points", "number"]]);
    }
  });

  it("renders a captioned table with row headers linked to detail pages", async () => {
    const el = await mount();
    const scroll = el.querySelector(".trope-table__scroll")!;
    expect(scroll.getAttribute("role")).toBe("region");
    expect(document.getElementById(scroll.getAttribute("aria-labelledby")!)?.textContent).toBe("Ships");
    const head = [...el.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    expect(head).toEqual(["Name ▲", "Size", "Points"]);
    const first = el.querySelector("tbody tr")!;
    expect(first.querySelector("th[scope=row] a")?.getAttribute("href")).toBe("/ships?ship=a");
    expect([...first.querySelectorAll("td")].map((td) => td.textContent)).toEqual(["Small", "3"]);
  });

  it("marks the sorted column with aria-sort and keeps focus on the header button", async () => {
    const el = await mount();
    const pointsButton = el.querySelector<HTMLButtonElement>("th[data-field=points] button")!;
    pointsButton.focus();
    pointsButton.click();
    pointsButton.click();
    expect(el.querySelector("th[data-field=points]")?.getAttribute("aria-sort")).toBe("descending");
    expect(el.querySelector("th[data-field=name]")?.hasAttribute("aria-sort")).toBe(false);
    expect(el.querySelector("th[data-field=size] button")).toBeNull();
    expect(document.activeElement).toBe(pointsButton);
  });

  it("pages with labelled previous/next buttons", async () => {
    const el = await mount();
    const [prev, next] = [...el.querySelectorAll<HTMLButtonElement>(".trope-table__pager button")];
    expect(el.querySelector(".trope-table__pager")?.getAttribute("aria-label")).toBe("Ships pages");
    expect(prev!.disabled).toBe(true);
    next!.click();
    expect(el.querySelector(".trope-table__page")?.textContent).toBe("Page 2 of 3");
    expect(el.querySelectorAll("tbody tr")).toHaveLength(2);
  });
});

describe("table agent tools", () => {
  it("summarizes list results with the table's columns", async () => {
    const agent = createAgentTools(config);
    const result = (await agent.call("list_ships", { size: "Large" })) as { items: object[] };
    expect(result.items).toEqual([{ id: "f", name: "Falcon", size: "Large", points: 8 }]);
  });
});
