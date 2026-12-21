import { describe, expect, it } from "vitest";
import { defineListDetail, resolveConfig } from "./config";
import { queryItems } from "../shared/query";
import { createListDetailController } from "./core";

interface Ship {
  id: string;
  name: string;
  size: string;
  points: number;
  tags: string[];
}

const ships: Ship[] = [
  { id: "xwing", name: "X-wing", size: "Small", points: 4, tags: ["Rebel", "Fighter"] },
  { id: "ywing", name: "Y-wing", size: "Small", points: 3, tags: ["Rebel", "Scum", "Bomber"] },
  { id: "falcon", name: "Millennium Falcon", size: "Large", points: 8, tags: ["Rebel", "Freighter"] },
];

const config = defineListDetail<Ship>({
  name: { singular: "ship" },
  items: ships,
  id: "id",
  fields: [
    { key: "id" },
    { key: "name" },
    { key: "size" },
    { key: "points", type: "number" },
    { key: "tags", type: "tags" },
  ],
  search: ["name"],
  filters: ["size", "tags"],
  list: { title: "name", sort: { key: "points" } },
  itemHref: (id) => (id ? `/ships/${id}` : "/ships"),
});

const ids = (items: Ship[]) => items.map((s) => s.id);

describe("resolveConfig", () => {
  it("fills labels, plural and default detail fields", () => {
    const r = resolveConfig(config);
    expect(r.plural).toBe("ships");
    expect(r.field("points").label).toBe("Points");
    expect(r.detailFields.map((f) => f.key)).toEqual(["size", "points", "tags"]);
  });

  it("rejects references to fields that don't exist", () => {
    expect(() =>
      resolveConfig({ ...config, filters: ["faction"] }),
    ).toThrow('"faction" is not one of the fields');
  });
});

describe("queryItems", () => {
  const r = resolveConfig(config);

  it("sorts by the configured key", () => {
    expect(ids(queryItems(config, r, ships, { sort: config.list.sort }))).toEqual(["ywing", "xwing", "falcon"]);
  });

  it("searches case-insensitively", () => {
    expect(ids(queryItems(config, r, ships, { text: "WING", sort: config.list.sort }))).toEqual(["ywing", "xwing"]);
  });

  it("filters on plain and tag fields, ignoring empty values", () => {
    expect(ids(queryItems(config, r, ships, { filters: { tags: "Scum", size: "" } }))).toEqual(["ywing"]);
    expect(ids(queryItems(config, r, ships, { filters: { size: "Large" } }))).toEqual(["falcon"]);
  });
});

describe("controller", () => {
  it("loads, narrows, opens and reports filter options", async () => {
    const c = createListDetailController(config);
    expect(c.getState().status).toBe("idle");
    await c.load();
    expect(c.getState().status).toBe("ready");
    expect(c.options("tags")).toEqual(["Bomber", "Fighter", "Freighter", "Rebel", "Scum"]);
    c.setFilter("size", "Small");
    expect(ids(c.visible())).toEqual(["ywing", "xwing"]);
    c.setOpenId("falcon");
    expect(c.openItem()?.name).toBe("Millennium Falcon");
    c.setOpenId("nope");
    expect(c.openItem()).toBeUndefined();
  });

  it("reports load failures", async () => {
    const c = createListDetailController({
      ...config,
      items: () => Promise.reject(new Error("offline")),
    });
    await c.load();
    expect(c.getState().status).toBe("error");
  });
});
