import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineDetail, defineDetailElement, type DetailConfig, type TropeDetailElement } from "../detail";
import { defineForm, defineFormElement, type FormConfig, type TropeFormElement } from "../form";
import { defineListDetail, defineListDetailElement, type ListDetailConfig, type TropeListDetailElement } from "../list-detail";
import { defineWizard, defineWizardElement, type TropeWizardElement, type WizardConfig } from "../wizard";

// `unsaved` says whether leaving would lose something. The app asks the question and guards its URLs.

beforeAll(() => {
  defineFormElement();
  defineWizardElement();
  defineDetailElement();
  defineListDetailElement();
});
afterEach(() => document.body.replaceChildren());

const type = (el: HTMLElement, name: string, value: string) => {
  const input = el.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  input.value = value;
  input.dispatchEvent(new Event("input"));
};
const tick = (el: HTMLElement, name: string, checked: boolean, value?: string) => {
  const input = el.querySelector<HTMLInputElement>(`[name="${name}"]${value ? `[value="${value}"]` : ""}`)!;
  input.checked = checked;
  input.dispatchEvent(new Event("change"));
};
const press = (el: HTMLElement, selector: string) => el.querySelector<HTMLButtonElement>(selector)!.click();
const later = () => new Promise((resolve) => setTimeout(resolve));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

describe("a form's unsaved changes", () => {
  function mount(config: Partial<FormConfig> = {}) {
    const onUnsaved = vi.fn();
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = defineForm({
      name: "beer",
      fields: [
        { type: "text", name: "name", label: "Name", required: true },
        { type: "number", name: "abv", label: "ABV" },
        { type: "checkbox", name: "hops", label: "Hops", options: ["citra", "saaz"] },
        { type: "checkbox", name: "gift", label: "Gift" },
        { type: "text", name: "note", label: "Note", showWhen: (v) => v.gift === true },
      ],
      initialValues: { name: "Stout", abv: 5, hops: ["saaz", "citra"] },
      onSubmit: () => {},
      onUnsaved,
      ...config,
    });
    document.body.append(el);
    return { el, onUnsaved };
  }

  it("is false to start, true after a change, and false when the change is undone", () => {
    const { el, onUnsaved } = mount();
    expect(el.unsaved).toBe(false);
    type(el, "name", "Porter");
    type(el, "name", "Porters");
    expect(el.unsaved).toBe(true);
    type(el, "name", "Stout");
    expect(el.unsaved).toBe(false);
    expect(onUnsaved.mock.calls).toEqual([[true], [false]]);
  });

  it("compares numbers by value and checkbox groups in any order", () => {
    const { el } = mount();
    type(el, "abv", "6");
    expect(el.unsaved).toBe(true);
    type(el, "abv", "5");
    tick(el, "hops", false, "saaz");
    expect(el.unsaved).toBe(true);
    tick(el, "hops", true, "saaz");
    expect(el.unsaved).toBe(false);
  });

  it("ignores what's in a hidden field", () => {
    const { el } = mount();
    tick(el, "gift", true);
    type(el, "note", "Cheers");
    tick(el, "gift", false);
    expect(el.unsaved).toBe(false);
  });

  it("is false inside onSubmit, so the app can navigate there, and stays false after", async () => {
    const seen: boolean[] = [];
    const { el } = mount({ onSubmit: () => void seen.push(el.unsaved) });
    type(el, "name", "Porter");
    press(el, ".trope-form__submit");
    await later();
    expect(seen).toEqual([false]);
    expect(el.unsaved).toBe(false);
    type(el, "name", "Stout");
    expect(el.unsaved).toBe(true);
  });

  it("is true again when the submit fails, and never false for one that doesn't validate", async () => {
    const { el, onUnsaved } = mount({ onSubmit: () => ({ error: "No." }) });
    type(el, "name", "");
    press(el, ".trope-form__submit");
    await later();
    expect(onUnsaved.mock.calls).toEqual([[true]]);
    type(el, "name", "Porter");
    press(el, ".trope-form__submit");
    await later();
    expect(el.unsaved).toBe(true);
    expect(onUnsaved.mock.calls).toEqual([[true], [false], [true]]);
  });

  it("counts what's typed while a submit is running", async () => {
    const saving = deferred<void>();
    const { el } = mount({ onSubmit: () => saving.promise });
    type(el, "name", "Porter");
    press(el, ".trope-form__submit");
    type(el, "name", "Porter 2");
    saving.resolve();
    await later();
    expect(el.unsaved).toBe(true);
  });

  it("is false after a reset", () => {
    const { el } = mount();
    type(el, "name", "Porter");
    el.controller!.reset();
    expect(el.unsaved).toBe(false);
  });

  it("is false once the form leaves the page, even if its submit fails afterwards", async () => {
    const saving = deferred<{ error: string }>();
    const { el, onUnsaved } = mount({ onSubmit: () => saving.promise });
    type(el, "name", "Porter");
    press(el, ".trope-form__submit");
    el.remove();
    saving.resolve({ error: "No." });
    await later();
    expect(el.unsaved).toBe(false);
    expect(onUnsaved).toHaveBeenLastCalledWith(false);

    const other = mount();
    type(other.el, "name", "Porter");
    other.el.remove();
    expect(other.onUnsaved.mock.calls).toEqual([[true], [false]]);
  });

  it("tells onCancel whether there are changes", () => {
    const onCancel = vi.fn();
    const { el } = mount({ onCancel });
    press(el, ".trope-form__cancel");
    type(el, "name", "Porter");
    press(el, ".trope-form__cancel");
    expect(onCancel.mock.calls).toEqual([[false], [true]]);
  });
});

describe("a wizard's unsaved changes", () => {
  function mount(config: Partial<WizardConfig> = {}) {
    const onUnsaved = vi.fn();
    const el = document.createElement("trope-wizard") as TropeWizardElement;
    el.config = defineWizard({
      name: "brew",
      title: "Brew",
      steps: [
        { id: "beer", title: "Beer", fields: [{ type: "text", name: "name", label: "Name" }] },
        { id: "size", title: "Size", fields: [{ type: "number", name: "litres", label: "Litres" }] },
      ],
      initialValues: { name: "Stout" },
      onSubmit: () => {},
      onUnsaved,
      ...config,
    });
    document.body.append(el);
    return { el, onUnsaved };
  }
  const next = async (el: HTMLElement) => {
    press(el, ".trope-form__submit");
    await later();
  };

  it("doesn't count moving between steps", async () => {
    const { el, onUnsaved } = mount();
    await next(el);
    await next(el);
    expect(el.controller!.getState().at).toBe("review");
    expect(el.unsaved).toBe(false);
    expect(onUnsaved).not.toHaveBeenCalled();
  });

  it("counts the open step as it's typed, and earlier steps, until each is undone", async () => {
    const { el, onUnsaved } = mount();
    type(el, "name", "Porter");
    expect(el.unsaved).toBe(true);
    await next(el);
    expect(el.unsaved).toBe(true);
    press(el, ".trope-form__cancel");
    type(el, "name", "Stout");
    expect(el.unsaved).toBe(false);
    expect(onUnsaved.mock.calls).toEqual([[true], [false]]);
  });

  it("is false inside onSubmit and after it, and true again if it fails", async () => {
    const seen: boolean[] = [];
    let result: { error: string } | undefined = { error: "No." };
    const { el } = mount({
      onSubmit: () => {
        seen.push(el.unsaved);
        return result;
      },
    });
    type(el, "name", "Porter");
    await next(el);
    await next(el);
    press(el, ".trope-wizard__submit");
    await later();
    expect(el.unsaved).toBe(true);
    result = undefined;
    press(el, ".trope-wizard__submit");
    await later();
    expect(seen).toEqual([false, false]);
    expect(el.unsaved).toBe(false);
  });

  it("does the same without a review page", async () => {
    const seen: boolean[] = [];
    const { el } = mount({ review: false, onSubmit: () => void seen.push(el.unsaved) });
    await next(el);
    type(el, "litres", "20");
    await next(el);
    expect(seen).toEqual([false]);
    expect(el.unsaved).toBe(false);
  });

  it("tells onExit whether there are changes, and is false once removed", () => {
    const onExit = vi.fn();
    const { el, onUnsaved } = mount({ onExit });
    press(el, ".trope-form__cancel");
    type(el, "name", "Porter");
    press(el, ".trope-form__cancel");
    expect(onExit.mock.calls).toEqual([[false], [true]]);
    el.remove();
    expect(el.unsaved).toBe(false);
    expect(onUnsaved).toHaveBeenLastCalledWith(false);
  });
});

interface Beer {
  id: string;
  name: string;
}
const beers: Beer[] = [
  { id: "a", name: "Stout" },
  { id: "b", name: "Mild" },
];
const base: Pick<DetailConfig<Beer>, "name" | "id" | "fields"> = { name: { singular: "beer" }, id: "id", fields: [{ key: "id" }, { key: "name" }] };
type Extra = Pick<DetailConfig<Beer>, "onUnsaved"> & { edit: NonNullable<DetailConfig<Beer>["edit"]> };

const editors = {
  "trope-detail": (extra: Extra) => {
    const el = document.createElement("trope-detail") as TropeDetailElement;
    el.config = defineDetail<Beer>({ ...base, title: "name", ...extra });
    el.item = beers[0];
    document.body.append(el);
    return { el, open: (id: string) => void (el.item = beers.find((b) => b.id === id)), edit: ".trope-detail__edit" };
  },
  "trope-list-detail": (extra: Extra) => {
    const el = document.createElement("trope-list-detail") as TropeListDetailElement;
    const config: ListDetailConfig<Beer> = { ...base, list: { title: "name" }, itemHref: (id) => `/${id ?? ""}`, ...extra };
    el.config = defineListDetail(config);
    el.items = beers;
    el.openId = "a";
    document.body.append(el);
    return { el, open: (id: string) => void (el.openId = id), edit: ".trope-ld__edit" };
  },
};

describe.each(Object.entries(editors))("editing in <%s>", (_name, create) => {
  function mount(edit: Partial<Extra["edit"]> = {}) {
    const onUnsaved = vi.fn();
    const made = create({ onUnsaved, edit: { onSave: () => {}, ...edit } });
    const { el } = made;
    press(el, made.edit);
    return { ...made, onUnsaved, editing: () => el.querySelector("form.trope-form") !== null };
  }

  it("follows the form, and is false when editing ends", () => {
    const { el, onUnsaved, editing } = mount();
    expect(el.unsaved).toBe(false);
    type(el, "name", "Porter");
    expect(el.unsaved).toBe(true);
    press(el, ".trope-form__cancel");
    expect(editing()).toBe(false);
    expect(el.unsaved).toBe(false);
    expect(onUnsaved.mock.calls).toEqual([[true], [false]]);
  });

  it("asks confirmDiscard only when there are changes, with the item, and keeps editing on false", async () => {
    const confirmDiscard = vi.fn(async (_beer: Beer) => false);
    const { el, edit, editing } = mount({ confirmDiscard });
    press(el, ".trope-form__cancel");
    expect(editing()).toBe(false);
    expect(confirmDiscard).not.toHaveBeenCalled();

    press(el, edit);
    type(el, "name", "Porter");
    press(el, ".trope-form__cancel");
    press(el, ".trope-form__cancel");
    await later();
    expect(confirmDiscard.mock.calls).toEqual([[beers[0]]]);
    expect(editing()).toBe(true);
    expect(el.querySelector<HTMLInputElement>("[name=name]")!.value).toBe("Porter");

    confirmDiscard.mockResolvedValue(true);
    press(el, ".trope-form__cancel");
    await later();
    expect(editing()).toBe(false);
    expect(document.activeElement).toBe(el.querySelector(edit));
  });

  it("ignores a late answer once another item is being edited", async () => {
    const answer = deferred<boolean>();
    const { el, open, edit, editing } = mount({ confirmDiscard: () => answer.promise });
    type(el, "name", "Porter");
    press(el, ".trope-form__cancel");
    open("b");
    press(el, edit);
    answer.resolve(true);
    await later();
    expect(editing()).toBe(true);
  });

  it("is false inside onSave, and true again if it fails", async () => {
    const seen: boolean[] = [];
    const { el } = mount({
      onSave: () => {
        seen.push(el.unsaved);
        return { error: "No." };
      },
    });
    type(el, "name", "Porter");
    press(el, ".trope-form__submit");
    await later();
    expect(seen).toEqual([false]);
    expect(el.unsaved).toBe(true);
  });

  it("ends editing when the app shows another item, so one item's values can't be saved onto another", () => {
    const { el, open, editing } = mount();
    type(el, "name", "Porter");
    open("b");
    expect(editing()).toBe(false);
    expect(el.unsaved).toBe(false);
    expect(el.textContent).toContain("Mild");
  });

  it("is false once removed", () => {
    const { el, onUnsaved } = mount();
    type(el, "name", "Porter");
    el.remove();
    expect(el.unsaved).toBe(false);
    expect(onUnsaved).toHaveBeenLastCalledWith(false);
  });
});

describe("a new config while there are unsaved changes", () => {
  afterEach(() => vi.restoreAllMocks());

  it("still starts the element over, but says so once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    defineFormElement();
    const config = (): FormConfig => ({ name: "x", fields: [{ type: "text", name: "a", label: "A" }], onSubmit: () => {} });
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = config();
    document.body.append(el);
    el.config = config();
    expect(warn).not.toHaveBeenCalled();
    for (const text of ["one", "two"]) {
      el.controller!.setValue("a", text);
      el.config = config();
      expect(el.querySelector("input")!.value).toBe("");
    }
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.lastCall![0]).toMatch(/<trope-form> was given a new config while it had unsaved changes/);
  });
});
