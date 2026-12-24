import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineListDetail, type ListDetailConfig } from "./config";
import { createListDetailController } from "./core";
import { defineListDetailElement, type TropeListDetailElement } from "./element";

beforeAll(() => defineListDetailElement());
afterEach(() => document.body.replaceChildren());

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
  itemHref: (id) => (id ? `/projects/${id}` : "/projects"),
});

/** `openId` is left alone when it isn't given, as in an app that hasn't set it. */
async function mount(cfg: ListDetailConfig<any> = config, openId?: string | null) {
  const el = document.createElement("trope-list-detail") as TropeListDetailElement;
  el.config = cfg;
  if (openId !== undefined) el.openId = openId;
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
      ["Alpha", "/projects/a"],
      ["Beta", "/projects/b"],
    ]);
    const search = el.querySelector<HTMLInputElement>("input[type=search]")!;
    expect(el.querySelector(`label[for="${search.id}"]`)?.textContent).toBe("Search projects");
    const options = [...el.querySelectorAll("select option")].map((o) => o.textContent);
    expect(options).toEqual(["All", "Active", "Paused"]);
    expect(el.querySelector("[role=status]")?.textContent).toBe("2 projects");
  });

  it("wraps each meta value with a space between, and draws titles with the field's render", async () => {
    const el = await mount({
      ...config,
      fields: [
        { key: "slug" },
        { key: "name", render: (v) => Object.assign(document.createElement("em"), { textContent: `${v}!` }) },
        { key: "status" },
        { key: "blurb" },
      ],
      list: { title: "name", meta: ["status", "blurb"] },
    });
    const meta = el.querySelector(".trope-ld__meta")!;
    expect([...meta.querySelectorAll<HTMLElement>("[data-field]")].map((m) => [m.dataset.field, m.textContent])).toEqual([["status", "Active"], ["blurb", "First"]]);
    expect(meta.textContent).toBe("Active First");
    expect(el.querySelector(".trope-ld__title > em")?.textContent).toBe("Alpha!");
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

  /** An app whose router sets openId from the href it's given, later, as most routers do. */
  async function mountWithRouter(openId?: string | null) {
    const visited: string[] = [];
    const el = await mount(
      {
        ...config,
        onNavigate: (href) => {
          visited.push(href);
          setTimeout(() => (el.openId = href.split("/")[2] ?? null));
        },
      },
      openId,
    );
    return { el, visited };
  }
  const detailOf = (el: HTMLElement) => el.querySelector<HTMLElement>(".trope-ld__detail")!;

  it("asks the app to open a row, moves focus, and goes back", async () => {
    const { el, visited } = await mountWithRouter(null);
    const detail = detailOf(el);
    el.querySelector<HTMLAnchorElement>("a[data-id=b]")!.click();
    expect(detail.hidden).toBe(true); // nothing opens until the app says so
    await vi.waitFor(() => expect(detail.hidden).toBe(false));
    expect(detail.querySelector("h2")?.textContent).toBe("Beta");
    expect([...detail.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["Status", "Blurb"]);
    expect(document.activeElement).toBe(detail.querySelector("h2"));

    el.querySelector<HTMLAnchorElement>(".trope-ld__back")!.click();
    await vi.waitFor(() => expect(detail.hidden).toBe(true));
    expect(document.activeElement).toBe(el.querySelector("a[data-id=b]"));
    expect(visited).toEqual(["/projects/b", "/projects"]);
  });

  it("stays put when the app declines to navigate", async () => {
    const el = await mount({ ...config, onNavigate: () => {} }, null);
    el.querySelector<HTMLAnchorElement>("a[data-id=b]")!.click();
    expect(detailOf(el).hidden).toBe(true);
  });

  it("shows the item the app says is open, without taking focus on page load", async () => {
    const el = await mount(config, "a");
    expect(detailOf(el).querySelector("h2")?.textContent).toBe("Alpha");
    expect(document.activeElement).toBe(document.body);
  });

  it("doesn't take focus when openId is first set after the items", async () => {
    const el = await mount();
    el.openId = "a";
    expect(detailOf(el).hidden).toBe(false);
    expect(document.activeElement).toBe(document.body);
    el.openId = "b"; // later changes are navigation, such as the Back button
    expect(document.activeElement).toBe(detailOf(el).querySelector("h2"));
  });

  it("moves focus to the heading on focus(), as when a router mounts it already open", async () => {
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    el.config = config;
    el.openId = "a";
    el.focus(); // before the items have loaded, and before it's in the page
    document.body.append(el);
    await vi.waitFor(() => expect(document.activeElement).toBe(detailOf(el).querySelector("h2")));
  });

  it("moves focus to the list on focus() when no item is open", async () => {
    const el = await mount(config, null);
    el.focus();
    expect(document.activeElement).toBe(el.querySelector(".trope-ld__list-view"));
  });

  it("uses the heading level asked for, and gives a missing item a heading", async () => {
    const el = await mount({ ...config, heading: 1 }, "a");
    expect(detailOf(el).querySelector(".trope-ld__heading")?.tagName).toBe("H1");
    el.openId = "zzz";
    expect(detailOf(el).querySelector("h1")?.textContent).toBe("That project doesn't exist.");
  });

    it("keeps the open item when the config is set again", async () => {
    const el = await mount(config, "a");
    el.config = { ...config };
    await vi.waitFor(() => expect(detailOf(el).querySelector("h2")?.textContent).toBe("Alpha"));
    expect(el.openId).toBe("a");
  });

  it("says so when the open item doesn't exist", async () => {
    const el = await mount(config, "zzz");
    expect(detailOf(el).textContent).toContain("That project doesn't exist.");
  });

  it("neither reads nor writes the URL", async () => {
    history.replaceState(null, "", "/?project=a");
    const { el } = await mountWithRouter(null);
    expect(detailOf(el).hidden).toBe(true);
    el.openId = "b";
    dispatchEvent(new PopStateEvent("popstate"));
    expect(detailOf(el).querySelector("h2")?.textContent).toBe("Beta");
    expect(location.search).toBe("?project=a");
    history.replaceState(null, "", "/");
  });

  it("needs itemHref", () => {
    expect(() => createListDetailController({ ...config, itemHref: undefined as never })).toThrow("needs `itemHref`");
  });

  it("shows detail.body as unlabelled main content, drawn by the field's render hook", async () => {
    const el = await mount({
      ...config,
      fields: [
        ...config.fields.filter((f) => f.key !== "blurb"),
        { key: "blurb", render: (value) => Object.assign(document.createElement("em"), { textContent: String(value) }) },
      ],
      detail: { body: "blurb" },
    }, "a");
    const detail = el.querySelector(".trope-ld__detail")!;
    expect(detail.querySelector(".trope-ld__body em")?.textContent).toBe("First");
    expect([...detail.querySelectorAll("dt")].map((d) => d.textContent)).toEqual(["Status"]);
  });
});
