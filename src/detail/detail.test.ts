import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineDetail, defineDetailElement, type DetailConfig, type TropeDetailElement } from ".";

// The app owns the item: it fetches one record, hands it over, and saves through onSave.

interface Batch {
  readonly id: string;
  readonly name: string;
  readonly style: string;
  readonly notes?: string;
}

const batch = (patch: Partial<Batch> = {}): Batch => Object.freeze({ id: "7", name: "Pale ale", style: "APA", notes: "Hazy.", ...patch });
const config = defineDetail<Batch>({
  name: { singular: "batch", plural: "batches" },
  id: "id",
  title: "name",
  fields: [{ key: "id" }, { key: "name" }, { key: "style" }, { key: "notes", type: "longtext" }],
});

function mount(extra: Partial<DetailConfig<Batch>> = {}, item?: Batch | null) {
  const el = document.createElement("trope-detail") as TropeDetailElement;
  el.config = { ...config, ...extra };
  if (item !== undefined) el.item = item;
  document.body.append(el);
  return el;
}
const heading = (el: Element) => el.querySelector<HTMLElement>(".trope-detail__heading");
const dts = (el: Element) => [...el.querySelectorAll("dt")].map((d) => d.textContent);

beforeAll(() => defineDetailElement());
afterEach(() => document.body.replaceChildren());

describe("<trope-detail>", () => {
  it("shows one item: its name as the heading, then its fields", () => {
    const el = mount({}, batch());
    expect(heading(el)?.tagName).toBe("H2");
    expect(heading(el)?.textContent).toBe("Pale ale");
    expect(dts(el)).toEqual(["Style", "Notes"]);
    expect(document.activeElement).toBe(document.body); // drawing never takes focus
  });

  it("says it's loading until the item arrives, and shows the app's error", () => {
    const el = mount();
    expect(el.textContent).toContain("Loading batch…");
    expect(el.querySelector(".trope-detail")?.getAttribute("aria-busy")).toBe("true");
    el.error = "Couldn't load the batch.";
    const error = el.querySelector<HTMLElement>(".trope-detail__error")!;
    expect(error.getAttribute("role")).toBe("alert");
    expect(error.textContent).toBe("Couldn't load the batch.");
    expect(el.textContent).not.toContain("Loading");
    el.error = undefined;
    el.item = batch();
    expect(error.hidden).toBe(true);
    expect(heading(el)?.textContent).toBe("Pale ale");
  });

  it("gives a missing item a heading of its own", () => {
    const el = mount({ heading: 1, labels: { notFound: "No such batch." } }, null);
    expect(heading(el)?.tagName).toBe("H1");
    expect(heading(el)?.textContent).toBe("No such batch.");
  });

  it("uses the heading level asked for, and the title field's render", () => {
    const el = mount(
      {
        heading: 1,
        fields: [...config.fields.filter((f) => f.key !== "name"), { key: "name", render: (v) => Object.assign(document.createElement("em"), { textContent: `${v}!` }) }],
      },
      batch(),
    );
    expect(heading(el)?.tagName).toBe("H1");
    expect(heading(el)?.querySelector("em")?.textContent).toBe("Pale ale!");
  });

  it("shows detail.body unlabelled, and only detail.fields after it", () => {
    const el = mount({ detail: { body: "notes", fields: ["style"] } }, batch());
    expect(el.querySelector(".trope-detail__body")?.textContent).toBe("Hazy.");
    expect(dts(el)).toEqual(["Style"]);
  });

  it("draws a back link only when asked, and gives plain clicks to onNavigate", () => {
    expect(mount({}, batch()).querySelector(".trope-detail__back")).toBeNull();
    const onNavigate = vi.fn();
    const el = mount({ back: { href: "/board", label: "Back to board" }, onNavigate }, batch());
    const back = el.querySelector<HTMLAnchorElement>(".trope-detail__back")!;
    expect([back.textContent, back.getAttribute("href")]).toEqual(["Back to board", "/board"]);
    back.click();
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith("/board");
  });

  it("redraws a new item in place, keeping focus, and ignores the same item again", () => {
    const el = mount({ edit: { onSave: () => {} } }, batch());
    const button = el.querySelector<HTMLButtonElement>(".trope-detail__edit")!;
    button.focus();
    el.item = batch({ name: "Pale ale #2" });
    expect(heading(el)?.textContent).toBe("Pale ale #2");
    expect(document.activeElement?.className).toBe("trope-detail__edit");
    const node = heading(el);
    el.item = el.item;
    expect(heading(el)).toBe(node);
  });

  it("keeps the item and its error when the config is set again", () => {
    const el = mount({}, batch());
    el.error = "Offline.";
    el.config = { ...config, heading: 3 };
    expect(heading(el)?.tagName).toBe("H3");
    expect(el.querySelector(".trope-detail__error")?.textContent).toBe("Offline.");
  });

  describe("editing", () => {
    const type = (el: Element, name: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`form [name=${name}]`)!;
      input.value = value;
      input.dispatchEvent(new Event("input"));
    };

    it("edits in a form, saves through onSave, and shows what the app sets", async () => {
      const onSave = vi.fn(async (_b: Batch, _v: Record<string, unknown>) => {});
      const el = mount({ edit: { onSave } }, batch());
      el.querySelector<HTMLButtonElement>(".trope-detail__edit")!.click();
      expect(document.activeElement).toBe(el.querySelector("form [name=name]"));
      el.item = batch({ style: "Changed elsewhere" }); // a refresh mid-edit leaves the form alone
      expect((el.querySelector("form [name=name]") as HTMLInputElement).value).toBe("Pale ale");
      type(el, "name", "Pale ale (dry hopped)");
      el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
      await vi.waitFor(() => expect(el.querySelector("form")).toBeNull());
      expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ style: "Changed elsewhere" }), expect.objectContaining({ name: "Pale ale (dry hopped)" }));
      expect(el.querySelector(".trope-detail__notice")?.textContent).toBe("Saved.");
      expect(document.activeElement).toBe(el.querySelector(".trope-detail__edit"));
      el.item = batch({ name: "Pale ale (dry hopped)" });
      expect(heading(el)?.textContent).toBe("Pale ale (dry hopped)");
    });

    it("shows an item onSave returns at once", async () => {
      const el = mount({ edit: { onSave: (b, v) => ({ item: { ...b, ...v } as Batch }) } }, batch());
      el.querySelector<HTMLButtonElement>(".trope-detail__edit")!.click();
      type(el, "name", "Renamed");
      el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
      await vi.waitFor(() => expect(heading(el)?.textContent).toBe("Renamed"));
    });

    it("keeps the form open with errors onSave returns", async () => {
      const el = mount({ edit: { onSave: () => ({ fieldErrors: { name: "Taken." } }) } }, batch());
      el.querySelector<HTMLButtonElement>(".trope-detail__edit")!.click();
      el.querySelector<HTMLButtonElement>(".trope-form__submit")!.click();
      await vi.waitFor(() => expect(el.querySelector(".trope-form__summary a")?.textContent).toBe("Taken."));
      expect(el.querySelector("form")).not.toBeNull();
    });
  });

  describe("focus()", () => {
    it("moves focus to the heading", () => {
      const el = mount({}, batch());
      el.focus();
      expect(document.activeElement).toBe(heading(el));
    });

    it("waits for the item when it's still loading, without taking focus for an error", () => {
      const el = mount();
      el.focus();
      el.error = "Slow.";
      expect(document.activeElement).toBe(document.body);
      el.item = batch();
      expect(document.activeElement).toBe(heading(el));
    });

    it("focuses the heading of a missing item", () => {
      const el = mount();
      el.focus();
      el.item = null;
      expect(document.activeElement).toBe(heading(el));
    });

    it("works before the element is in the page, as when a router mounts it", () => {
      const el = document.createElement("trope-detail") as TropeDetailElement;
      el.config = config;
      el.item = batch();
      el.focus();
      document.body.append(el);
      expect(document.activeElement).toBe(heading(el));
    });
  });
});

describe("the edit form", () => {
  it("says it's saving, and gives onSave a field that's only the form's", async () => {
    let finish = () => {};
    const onSave = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    const el = mount({ edit: { fields: [{ type: "text", name: "name", label: "Name" }, { type: "text", name: "reason", label: "Why?", formOnly: true }], onSave } }, batch());
    el.controller!.edit();
    const reason = el.querySelector<HTMLInputElement>('[name="reason"]')!;
    expect(reason.value).toBe("");
    reason.value = "Typo";
    reason.dispatchEvent(new Event("input"));
    el.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledWith(batch(), { name: "Pale ale", reason: "Typo" }));
    expect(el.querySelector(".trope-form__submit")!.textContent).toBe("Saving…");
    finish();
    await vi.waitFor(() => expect(el.textContent).toContain("Saved."));
  });

  it("puts focus on the chosen radio when that comes first", () => {
    const el = mount({ edit: { fields: [{ type: "radio", name: "style", label: "Style", options: ["IPA", "APA"] }], onSave: () => {} } }, batch());
    el.controller!.edit();
    expect((document.activeElement as HTMLInputElement).value).toBe("APA");
  });
});
