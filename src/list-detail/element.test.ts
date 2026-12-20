import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineListDetail } from "./config";
import { defineListDetailElement, type TropeListDetailElement } from "./element";

beforeAll(() => defineListDetailElement());
afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, "", "/");
});

const config = defineListDetail({
  name: { singular: "project" },
  items: [
    { slug: "a", name: "Alpha", status: "Active", blurb: "First" },
    { slug: "b", name: "Beta", status: "Paused", blurb: "Second" },
  ],
  id: "slug",
  fields: [{ key: "slug" }, { key: "name" }, { key: "status" }, { key: "blurb" }],
  search: ["name"],
  filters: ["status"],
  list: { title: "name" },
});

async function mount(cfg = config) {
  const el = document.createElement("trope-list-detail") as TropeListDetailElement;
  el.config = cfg;
  document.body.append(el);
  await vi.waitFor(() => expect(el.controller?.getState().status).toBe("ready"));
  return el;
}

const rows = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLAnchorElement>(".trope-ld__row")].map((a) => [
    a.querySelector(".trope-ld__title")?.textContent,
    a.getAttribute("href"),
  ]);

describe("<trope-list-detail>", () => {
  it("renders rows as real links and a labelled search and filter", async () => {
    const el = await mount();
    expect(rows(el)).toEqual([
      ["Alpha", "/?project=a"],
      ["Beta", "/?project=b"],
    ]);
    const search = el.querySelector<HTMLInputElement>("input[type=search]")!;
    expect(el.querySelector(`label[for="${search.id}"]`)?.textContent).toBe("Search projects");
    const options = [...el.querySelectorAll("select option")].map((o) => o.textContent);
    expect(options).toEqual(["All", "Active", "Paused"]);
    expect(el.querySelector("[role=status]")?.textContent).toBe("2 projects");
  });

  it("narrows the list as you type", async () => {
    const el = await mount();
    const search = el.querySelector<HTMLInputElement>("input[type=search]")!;
    search.value = "bet";
    search.dispatchEvent(new Event("input"));
    expect(rows(el).map(([t]) => t)).toEqual(["Beta"]);
    search.value = "zzz";
    search.dispatchEvent(new Event("input"));
    expect(el.querySelector("[role=status]")?.textContent).toBe("No projects match.");
  });

  it("opens the detail on click, puts it in the URL, and goes back", async () => {
    const el = await mount();
    const onSelect = vi.fn();
    el.addEventListener("trope-list-detail:select", onSelect);
    el.querySelector<HTMLAnchorElement>("a[data-id=b]")!.click();

    expect(location.search).toBe("?project=b");
    const detail = el.querySelector<HTMLElement>(".trope-ld__detail")!;
    expect(detail.hidden).toBe(false);
    expect(detail.querySelector("h2")?.textContent).toBe("Beta");
    expect([...detail.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["Status", "Blurb"]);
    expect(document.activeElement).toBe(detail.querySelector("h2"));
    expect(onSelect).toHaveBeenLastCalledWith(expect.objectContaining({ detail: { id: "b" } }));

    el.querySelector<HTMLAnchorElement>(".trope-ld__back")!.click();
    expect(location.search).toBe("");
    expect(detail.hidden).toBe(true);
    expect(document.activeElement).toBe(el.querySelector("a[data-id=b]"));
  });

  it("opens the item already in the URL", async () => {
    history.replaceState(null, "", "/?project=a");
    const el = await mount();
    expect(el.querySelector(".trope-ld__detail h2")?.textContent).toBe("Alpha");
  });

  it("says so when the URL names a missing item", async () => {
    history.replaceState(null, "", "/?project=zzz");
    const el = await mount();
    expect(el.querySelector(".trope-ld__detail")?.textContent).toContain("That project doesn't exist.");
  });

  it("shows detail.body as unlabelled main content, drawn by the field's render hook", async () => {
    history.replaceState(null, "", "/?project=a");
    const el = await mount({
      ...config,
      fields: [
        ...config.fields.filter((f) => f.key !== "blurb"),
        { key: "blurb", render: (value) => Object.assign(document.createElement("em"), { textContent: String(value) }) },
      ],
      detail: { body: "blurb" },
    });
    const detail = el.querySelector(".trope-ld__detail")!;
    expect(detail.querySelector(".trope-ld__body em")?.textContent).toBe("First");
    expect([...detail.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["Status"]);
  });

  it("drops the previous item's #anchor when moving to another item", async () => {
    history.replaceState(null, "", "/?project=a#notes");
    const el = await mount();
    el.controller!.select("b");
    expect(location.search + location.hash).toBe("?project=b");
  });
});
