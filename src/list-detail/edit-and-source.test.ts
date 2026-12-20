import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgentTools, createListDetailController, defineListDetail, defineListDetailElement, type TropeListDetailElement } from ".";
import { filterValues, searchItems } from "../query";

interface Project {
  slug: string;
  name: string;
  status: string;
  stack: string[];
  notes: string;
}

const seed = (): Project[] => [
  { slug: "tropes", name: "tropes", status: "Active", stack: ["TypeScript"], notes: "UI flows." },
  { slug: "notes", name: "Setup notes", status: "Paused", stack: ["Markdown"], notes: "Dotfiles." },
];

const base = (items: Project[] | ((q: any) => Project[]) = seed()) =>
  defineListDetail<Project>({
    name: { singular: "project" },
    items,
    id: "slug",
    fields: [{ key: "slug" }, { key: "name" }, { key: "status" }, { key: "stack", type: "tags" }, { key: "notes", type: "longtext" }],
    search: ["name"],
    filters: ["status"],
    list: { title: "name" },
  });

describe("filtering: source", () => {
  it("passes the query to items and shows what comes back without filtering again", async () => {
    const items = vi.fn((q: { text?: string }) => (q.text ? [seed()[1]!] : seed()));
    const c = createListDetailController({ ...base(items), filtering: "source" });
    await c.load();
    expect(items).toHaveBeenLastCalledWith({ text: "", filters: {}, sort: undefined });
    vi.useFakeTimers();
    c.setText("zzz"); // wouldn't match "Setup notes" locally; the source decides
    await vi.advanceTimersByTimeAsync(300);
    vi.useRealTimers();
    expect(items).toHaveBeenLastCalledWith(expect.objectContaining({ text: "zzz" }));
    expect(c.visible().map((p) => p.slug)).toEqual(["notes"]);
    // Filter choices still come from the unfiltered list.
    expect(c.options("status")).toEqual(["Active", "Paused"]);
  });

  it("ignores an answer that arrives after a newer request", async () => {
    let resolveSlow!: (v: Project[]) => void;
    const items = vi
      .fn()
      .mockImplementationOnce(() => new Promise<Project[]>((r) => (resolveSlow = r)))
      .mockImplementationOnce(() => [seed()[0]!]);
    const c = createListDetailController({ ...base(items), filtering: "source" });
    const first = c.load();
    await c.load();
    resolveSlow(seed());
    await first;
    expect(c.getState().items.map((p) => p.slug)).toEqual(["tropes"]);
  });

  it("agent tools let the source answer the query too", async () => {
    const items = vi.fn((q: { filters?: Record<string, string> }) =>
      q.filters?.status ? seed().filter((p) => p.status === q.filters!.status) : seed(),
    );
    const agent = createAgentTools({ ...base(items), filtering: "source" });
    const result = (await agent.call("list_projects", { status: "Paused" })) as { items: { slug: string }[]; facets: object };
    expect(result.items.map((p) => p.slug)).toEqual(["notes"]);
    expect(result.facets).toEqual({ status: ["Active", "Paused"] });
  });
});

describe("tropes/query", () => {
  it("searches and lists filter values the way the UI does", () => {
    const config = base();
    expect(searchItems(config, seed(), { text: "SETUP" }).map((p) => p.slug)).toEqual(["notes"]);
    expect(searchItems(config, seed(), { filters: { status: "Active" } }).map((p) => p.slug)).toEqual(["tropes"]);
    expect(filterValues(config, "stack", seed())).toEqual(["Markdown", "TypeScript"]);
  });
});

describe("edit mode", () => {
  beforeAll(() => defineListDetailElement());
  afterEach(() => {
    document.body.replaceChildren();
    history.replaceState(null, "", "/");
  });

  async function mount(onSave: (item: Project, values: Record<string, unknown>) => unknown, items = seed()) {
    history.replaceState(null, "", "/?project=tropes");
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    el.config = { ...base(items), edit: { onSave: onSave as never } };
    document.body.append(el);
    await vi.waitFor(() => expect(el.querySelector(".trope-ld__edit")).not.toBeNull());
    return el;
  }

  it("opens a prefilled form with focus in its first field, and Cancel returns to the Edit button", async () => {
    const el = await mount(() => {});
    const button = el.querySelector<HTMLButtonElement>(".trope-ld__edit")!;
    expect(button.textContent).toBe("Edit project");
    button.click();
    const form = el.querySelector("form")!;
    expect(form.getAttribute("aria-label")).toBe("Edit project");
    expect(document.activeElement).toBe(form.querySelector("[name=name]"));
    expect(form.querySelector<HTMLInputElement>("[name=stack]")!.value).toBe("TypeScript");
    expect(form.querySelector<HTMLTextAreaElement>("[name=notes]")!.value).toBe("UI flows.");
    expect(form.querySelector("[name=slug]")).toBeNull(); // the id isn't editable
    el.querySelector<HTMLButtonElement>(".trope-form__cancel")!.click();
    expect(el.querySelector("form")).toBeNull();
    expect(document.activeElement).toBe(el.querySelector(".trope-ld__edit"));
  });

  it("saves through onSave, shows the returned item, and says so", async () => {
    const onSave = vi.fn((item: Project, values: Record<string, unknown>) => ({ item: { ...item, ...values } as Project }));
    const el = await mount(onSave);
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    const name = el.querySelector<HTMLInputElement>("[name=name]")!;
    name.value = "tropes (renamed)";
    name.dispatchEvent(new Event("input"));
    const stack = el.querySelector<HTMLInputElement>("[name=stack]")!;
    stack.value = "TypeScript, Web Components";
    stack.dispatchEvent(new Event("input"));
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await vi.waitFor(() => expect(el.querySelector("form")).toBeNull());
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ slug: "tropes" }), expect.objectContaining({ stack: ["TypeScript", "Web Components"] }));
    expect(el.querySelector(".trope-ld__heading")?.textContent).toBe("tropes (renamed)");
    expect(el.querySelector(".trope-ld__notice")?.textContent).toBe("Saved.");
    expect(document.activeElement).toBe(el.querySelector(".trope-ld__edit"));
  });

  it("keeps the form open and shows errors onSave returns, even for fields the form lacks", async () => {
    const el = await mount(() => ({ fieldErrors: { name: "That name is taken.", owner: "You can't edit this one." } }));
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await vi.waitFor(() => expect(el.querySelector(".trope-form__summary a")?.textContent).toBe("That name is taken."));
    expect(el.querySelector(".trope-form__summary li")?.textContent).toBe("You can't edit this one.");
    expect(el.querySelector("form")).not.toBeNull();
  });

  it("asks items again when onSave returns nothing", async () => {
    const store = seed();
    const items = vi.fn(() => store);
    const el = await mount((item, values) => {
      Object.assign(store.find((p) => p.slug === item.slug)!, values);
    }, items as never);
    const calls = items.mock.calls.length;
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await vi.waitFor(() => expect(items.mock.calls.length).toBe(calls + 1));
  });
});
