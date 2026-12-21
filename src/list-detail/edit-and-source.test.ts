import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createAgentTools, createListDetailController, defineListDetail, defineListDetailElement, type ListDetailConfig, type TropeListDetailElement } from ".";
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
    itemHref: (id) => (id ? `/projects/${id}` : "/projects"),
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
  });

  async function mount(onSave: (item: Project, values: Record<string, unknown>) => unknown, items = seed(), extra: Partial<ListDetailConfig<Project>> = {}) {
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    el.config = { ...base(items), edit: { onSave: onSave as never }, ...extra };
    el.openId = "tropes";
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

  it("asks the app to navigate when saving changes the id, and shows the saved item meanwhile", async () => {
    const onNavigate = vi.fn();
    const el = await mount((item) => ({ item: { ...item, slug: "tropes-2", name: "Renamed" } }), seed(), { onNavigate });
    const heading = () => el.querySelector(".trope-ld__heading")?.textContent;
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
    await vi.waitFor(() => expect(onNavigate).toHaveBeenCalledExactlyOnceWith("/projects/tropes-2"));
    expect(heading()).toBe("Renamed");
    el.openId = "tropes-2";
    expect(heading()).toBe("Renamed");
    expect(el.querySelector(".trope-ld__notice")?.textContent).toBe("Saved.");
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

describe("edit mode with configured fields", () => {
  beforeAll(() => defineListDetailElement());
  afterEach(() => {
    document.body.replaceChildren();
  });

  interface Batch {
    id: string;
    name: string;
    hops?: string[];
    kegged?: boolean;
  }

  async function edit(batch: Batch) {
    const onSave = vi.fn((_item: Batch, _values: Record<string, unknown>) => {});
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    el.config = defineListDetail<Batch>({
      name: { singular: "batch", plural: "batches" },
      items: [batch],
      id: "id",
      // `kegged` has no type on purpose: the form field's kind has to be enough.
      fields: [{ key: "id" }, { key: "name" }, { key: "hops", type: "tags" }, { key: "kegged" }],
      list: { title: "name" },
      itemHref: (id) => (id ? `/batches/${id}` : "/batches"),
      edit: {
        fields: [
          { kind: "checkboxes", name: "hops", label: "Hops", options: ["Citra", "Mosaic", "Saaz"] },
          { kind: "checkbox", name: "kegged", label: "Kegged" },
        ],
        onSave,
      },
    });
    el.openId = batch.id;
    document.body.append(el);
    await vi.waitFor(() => expect(el.querySelector(".trope-ld__edit")).not.toBeNull());
    el.querySelector<HTMLButtonElement>(".trope-ld__edit")!.click();
    const box = (value: string) => el.querySelector<HTMLInputElement>(`[name=hops][value=${value}]`)!;
    const save = async () => {
      el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
      await vi.waitFor(() => expect(onSave).toHaveBeenCalled());
      return onSave.mock.calls[0]![1];
    };
    return { el, box, save };
  }

  it("prefills checkboxes from an array and saves them untouched as the same array", async () => {
    const { box, save } = await edit({ id: "1", name: "Hazy", hops: ["Citra", "Mosaic"], kegged: true });
    expect(["Citra", "Mosaic", "Saaz"].map((hop) => box(hop).checked)).toEqual([true, true, false]);
    expect(await save()).toEqual({ hops: ["Citra", "Mosaic"], kegged: true });
  });

  it("adds to the ticked boxes instead of replacing them", async () => {
    const { box, save } = await edit({ id: "1", name: "Hazy", hops: ["Citra", "Mosaic"] });
    box("Saaz").checked = true;
    box("Saaz").dispatchEvent(new Event("change"));
    expect(await save()).toMatchObject({ hops: ["Citra", "Mosaic", "Saaz"] });
  });

  it("saves an empty array when the item has no value for a checkboxes field", async () => {
    const { save } = await edit({ id: "1", name: "Hazy" });
    expect(await save()).toEqual({ hops: [], kegged: false });
  });

  it("leaves a checkbox unticked for false, whatever the item field's type", async () => {
    const { el, save } = await edit({ id: "1", name: "Hazy", hops: [], kegged: false });
    expect(el.querySelector<HTMLInputElement>("[name=kegged]")!.checked).toBe(false);
    expect(await save()).toMatchObject({ kegged: false });
  });
});
