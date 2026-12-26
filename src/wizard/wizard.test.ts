import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createWizardController, createWizardTool, defineWizard, defineWizardElement, type TropeWizardElement, type WizardConfig, type WizardController } from ".";

const onboarding = (onSubmit: WizardConfig["onSubmit"] = () => {}) =>
  defineWizard({
    name: "onboarding",
    title: "Set up your profile",
    steps: [
      { id: "you", title: "About you", fields: [{ kind: "text", name: "name", label: "Name", required: true }] },
      {
        id: "work",
        title: "Your work",
        fields: [{ kind: "radio", name: "role", label: "Role", required: true, options: [{ value: "dev", label: "Developer" }, { value: "design", label: "Designer" }] }],
      },
      {
        id: "stack",
        title: "Your stack",
        showWhen: (v) => v.role === "dev",
        fields: [{ kind: "checkboxes", name: "langs", label: "Languages", options: ["TypeScript", "Rust"] }],
      },
    ],
    onSubmit,
  });

beforeAll(() => defineWizardElement());
afterEach(() => document.body.replaceChildren());

function mount(config = onboarding()) {
  const el = document.createElement("trope-wizard") as TropeWizardElement;
  el.config = config;
  document.body.append(el);
  return el;
}
const type = (el: HTMLElement, name: string, value: string) => {
  const input = el.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  input.value = value;
  input.dispatchEvent(new Event("input"));
};
const choose = (el: HTMLElement, name: string, value: string) => {
  const input = el.querySelector<HTMLInputElement>(`[name="${name}"][value="${value}"]`)!;
  input.checked = true;
  input.dispatchEvent(new Event("change"));
};
const press = (el: HTMLElement, selector: string) => el.querySelector<HTMLButtonElement>(selector)!.click();
const heading = (el: HTMLElement) => el.querySelector(".trope-wizard__heading")!;

describe("<trope-wizard>", () => {
  it("shows progress in the heading and marks the current step", () => {
    const el = mount();
    expect(heading(el).textContent).toBe("Step 1 of 2 About you");
    const steps = [...el.querySelectorAll(".trope-wizard__step")];
    expect(steps.map((s) => s.textContent)).toEqual(["About you", "Your work"]); // "Your stack" isn't shown yet
    expect(steps[0]!.getAttribute("aria-current")).toBe("step");
    expect(el.querySelector(".trope-form__cancel")).toBeNull(); // no Back on the first step
  });

  it("checks only the current step, then moves on with focus on the new heading", async () => {
    const el = mount();
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(document.activeElement?.className).toBe("trope-form__summary"));
    type(el, "name", "Wedge");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Step 2 of 2 Your work"));
    expect(document.activeElement).toBe(heading(el));
    expect(el.querySelector(".trope-wizard__step[data-done]")?.textContent).toBe("About you (done)");
  });

  it("keeps the hidden (done) text inside the step list, so a scrolling list can't widen the page", async () => {
    const el = mount();
    type(el, "name", "Wedge");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(el.querySelector(".trope-wizard__step[data-done]")).not.toBeNull());
    const done = el.querySelector(".trope-wizard__step[data-done]")!;
    const text = [...done.querySelectorAll<HTMLElement>("*")].find((n) => n.style.position === "absolute")!;
    const positioned = text.parentElement!.closest<HTMLElement>('[style*="position"]');
    expect(positioned && done.contains(positioned)).toBe(true);
  });

  it("reveals a conditional step, and Back keeps what was typed without checking it", async () => {
    const el = mount();
    type(el, "name", "Wedge");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toContain("Your work"));
    choose(el, "role", "dev");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Step 3 of 3 Your stack"));
    choose(el, "langs", "Rust");
    press(el, ".trope-form__cancel"); // Back
    await vi.waitFor(() => expect(heading(el).textContent).toContain("Your work"));
    expect(el.controller!.getState().values.langs).toEqual(["Rust"]);
    expect(el.querySelector<HTMLInputElement>('[name=role][value="dev"]')!.checked).toBe(true);
  });

  async function toReview(el: TropeWizardElement) {
    type(el, "name", "Wedge");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toContain("Your work"));
    choose(el, "role", "design");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Check your answers"));
  }

  it("reviews answers by label, and Change returns to the field, then to the review", async () => {
    const el = mount();
    await toReview(el);
    const rows = [...el.querySelectorAll(".trope-wizard__answer")].map((r) => [r.querySelector("dt")?.textContent, r.querySelector("dd")?.textContent]);
    expect(rows).toEqual([
      ["Name", "Wedge"],
      ["Role", "Designer"],
    ]);
    const change = el.querySelectorAll<HTMLButtonElement>(".trope-wizard__change")[0]!;
    expect(change.textContent).toBe("Change Name"); // "Name" is visually hidden but read out
    change.click();
    await vi.waitFor(() => expect(document.activeElement).toBe(el.querySelector("[name=name]")));
    expect(el.querySelector(".trope-form__submit")?.textContent).toBe("Check your answers");
    type(el, "name", "Wedge Antilles");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Check your answers"));
    expect(el.querySelector(".trope-wizard__answer dd")?.textContent).toBe("Wedge Antilles");
  });

  it("submits the shown steps' answers, and sends errors back to the step they belong to", async () => {
    const onSubmit = vi.fn().mockReturnValueOnce({ fieldErrors: { name: "That name is taken." } }).mockReturnValueOnce(undefined);
    const el = mount(onboarding(onSubmit));
    const onSuccess = vi.fn();
    el.addEventListener("trope-wizard:success", onSuccess);
    await toReview(el);
    press(el, ".trope-wizard__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toContain("About you"));
    expect(document.activeElement?.className).toBe("trope-form__summary");
    expect(el.querySelector(".trope-form__summary a")?.textContent).toBe("That name is taken.");
    type(el, "name", "Wedge 2");
    press(el, ".trope-form__submit"); // goes straight back to the review
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Check your answers"));
    press(el, ".trope-wizard__submit");
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenLastCalledWith({ name: "Wedge 2", role: "design" });
  });
});

/** Continue from the open step with these values in its form, as the form reports them. */
const answer = (wizard: WizardController, values: Record<string, unknown>) => wizard.stepForm(wizard.step()!, () => values).onSubmit(values);
/** What the open step's form starts with. */
const starts = (wizard: WizardController) => wizard.stepForm(wizard.step()!, () => ({})).initialValues!;
/** Press the open step's second button, with these values in its form. */
const goBack = (wizard: WizardController, values: Record<string, unknown>) => wizard.stepForm(wizard.step()!, () => values).onCancel!(false);
const readOut = (wizard: WizardController) => wizard.steps().flatMap((s) => wizard.answers(s)).map((a) => [a.name, a.text]);

describe("the review's answers", () => {
  const batch = (extra: Partial<WizardConfig> = {}) =>
    createWizardController({
      name: "batch",
      title: "New batch",
      steps: [
        {
          id: "beer",
          title: "The beer",
          fields: [
            { kind: "date", name: "brewed", label: "Brewed" },
            { kind: "number", name: "gravity", label: "Gravity", step: 0.001 },
            { kind: "number", name: "liters", label: "Liters" },
            { kind: "number", name: "year", label: "Year" },
          ],
        },
      ],
      onSubmit: () => {},
      ...extra,
    });
  const date = new Date(Date.UTC(2026, 11, 20)).toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });

  it("formats dates and numbers, with the decimals of the field's step and no rounding", async () => {
    const wizard = batch();
    await answer(wizard, { brewed: "2026-12-20", gravity: 1.06, liters: 12000.12345, year: undefined });
    expect(readOut(wizard)).toEqual([
      ["brewed", date],
      ["gravity", (1.06).toLocaleString(undefined, { minimumFractionDigits: 3 })],
      ["liters", (12000.12345).toLocaleString(undefined, { maximumFractionDigits: 5 })],
      ["year", "Not given"],
    ]);
  });

  it("uses the config's format, which gets every answer, but not for empty ones", async () => {
    const wizard = batch({ format: { year: (v) => String(v), liters: (v, answers) => `${v} l at ${answers.gravity}`, brewed: () => "never" } });
    await answer(wizard, { brewed: "", gravity: 1.06, liters: 20, year: 2026 });
    const shown = Object.fromEntries(readOut(wizard));
    expect(shown).toMatchObject({ year: "2026", liters: "20 l at 1.06", brewed: "Not given" });
    expect(() => batch({ format: { nope: String } })).toThrow('"nope"');
  });

  it("never shows a password", async () => {
    const el = mount({ name: "x", title: "X", steps: [{ id: "a", title: "A", fields: [{ kind: "password", name: "pw", label: "Password" }] }], onSubmit: () => {} });
    type(el, "pw", "hunter2");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(heading(el).textContent).toBe("Check your answers"));
    const dd = el.querySelector(".trope-wizard__answer dd")!;
    expect(dd.querySelector("[aria-hidden=true]")?.textContent).toBe("••••••••");
    expect(dd.textContent).toBe("••••••••Hidden");
    expect(el.textContent).not.toContain("hunter2");
  });

  it("leaves out an answer whose field is hidden by a later change, here and in onSubmit", async () => {
    const onSubmit = vi.fn();
    const el = mount({
      name: "contact",
      title: "Contact",
      steps: [{ id: "how", title: "How", fields: [
        { kind: "radio", name: "how", label: "How", options: ["Email", "Phone"] },
        { kind: "tel", name: "phone", label: "Phone number", showWhen: (v) => v.how === "Phone" },
      ] }],
      onSubmit,
    });
    const labels = () => [...el.querySelectorAll(".trope-wizard__answer dt")].map((dt) => dt.textContent);
    choose(el, "how", "Phone");
    type(el, "phone", "555");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(labels()).toEqual(["How", "Phone number"]));
    press(el, ".trope-wizard__change");
    choose(el, "how", "Email");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(labels()).toEqual(["How"]));
    press(el, ".trope-wizard__submit");
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ how: "Email" }));
  });
});

describe("a combobox that looks its options up, in a wizard", () => {
  const people = [{ value: "7", label: "Ana" }, { value: "8", label: "Ben" }];
  const config = (extra: object = {}, more: Partial<WizardConfig> = {}): WizardConfig => ({
    name: "task",
    title: "Task",
    steps: [{ id: "who", title: "Who", fields: [{ group: "People", fields: [
      { kind: "combobox", name: "owner", label: "Owner", options: async (q: string) => people.filter((p) => p.label.includes(q)), ...extra },
    ] }] }],
    onSubmit: () => {},
    ...more,
  });
  const box = (el: HTMLElement) => el.querySelector<HTMLInputElement>("input[role=combobox]")!;
  const shown = (el: HTMLElement) => el.querySelector(".trope-wizard__answer dd")?.textContent;

  it("shows a picked option's label on the review and when the step is reopened", async () => {
    const el = mount(config());
    type(el, "owner", "Ana");
    await vi.waitFor(() => expect(el.querySelector(".trope-combobox__option")).not.toBeNull());
    press(el, ".trope-combobox__option");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(shown(el)).toBe("Ana"));
    expect(el.controller!.getState().values.owner).toBe("7");
    press(el, ".trope-wizard__change");
    expect(box(el).value).toBe("Ana");
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(shown(el)).toBe("Ana"));
  });

  it("uses labelFor for a restored draft", async () => {
    const labelFor = vi.fn(async () => "Ana");
    const el = mount(config({ labelFor }, { initialValues: { owner: "7" } }));
    await vi.waitFor(() => expect(box(el).value).toBe("Ana"));
    press(el, ".trope-form__submit");
    await vi.waitFor(() => expect(shown(el)).toBe("Ana"));
    press(el, ".trope-wizard__change");
    expect(box(el).value).toBe("Ana");
    expect(labelFor).toHaveBeenCalledOnce();
  });
});

describe("leaving a step", () => {
  const second = (wizard: WizardController) => {
    const form = wizard.stepForm(wizard.step()!, () => ({}));
    return form.onCancel && form.labels!.cancel;
  };

  it("says Cancel on the first step, which calls onExit, and Back after that", async () => {
    const onExit = vi.fn();
    const wizard = createWizardController({ ...onboarding(), onExit });
    expect(second(wizard)).toBe("Cancel");
    goBack(wizard, { name: "Wedge" });
    expect(onExit).toHaveBeenCalledWith(true);
    await answer(wizard, { name: "Wedge" });
    expect(second(wizard)).toBe("Back");
    expect(second(createWizardController({ ...onboarding(), onExit, labels: { exit: "Leave" } }))).toBe("Leave");
    expect(second(createWizardController(onboarding()))).toBeUndefined();
  });

  it("goes Back to the review after Change, with the answer as it was", async () => {
    const onExit = vi.fn();
    for (const config of [onboarding(), { ...onboarding(), onExit }]) {
      const wizard = createWizardController(config);
      await answer(wizard, { name: "Wedge" });
      await answer(wizard, { role: "design" });
      for (const [field, typed] of [["name", { name: "" }], ["role", { role: "dev" }]] as const) {
        wizard.change(field);
        expect(second(wizard)).toBe("Back");
        goBack(wizard, typed);
        expect(wizard.getState()).toMatchObject({ at: "review", returning: false, values: { name: "Wedge", role: "design" } });
      }
    }
    expect(onExit).not.toHaveBeenCalled();
  });

  it("doesn't skip a step that a change revealed", async () => {
    const wizard = createWizardController(onboarding());
    await answer(wizard, { name: "Wedge" });
    await answer(wizard, { role: "design" });
    wizard.change("role");
    await answer(wizard, { role: "dev" });
    expect(wizard.getState().at).toBe("stack");
    goBack(wizard, { langs: [] });
    expect(wizard.getState().at).toBe("work");
  });
});

describe("a step's defaults", () => {
  const gravities: Record<string, number> = { stout: 1.06, ipa: 1.05 };
  const brew = (extra: Partial<WizardConfig> = {}, defaults = (a: Record<string, unknown>): Record<string, unknown> => ({ og: gravities[String(a.style)] })) =>
    createWizardController({
      name: "brew",
      title: "Brew",
      steps: [
        { id: "beer", title: "Beer", fields: [{ kind: "select", name: "style", label: "Style", options: ["stout", "ipa", "other"] }] },
        { id: "recipe", title: "Recipe", defaults, fields: [{ kind: "number", name: "og", label: "Gravity" }, { kind: "text", name: "notes", label: "Notes" }] },
      ],
      onSubmit: () => {},
      ...extra,
    });

  it("come from earlier answers, and are worked out again if left alone", async () => {
    const wizard = brew();
    await answer(wizard, { style: "stout" });
    expect(starts(wizard).og).toBe(1.06);
    goBack(wizard, { og: 1.06, notes: "Dark" });
    expect(wizard.getState().values).toEqual({ style: "stout", notes: "Dark" });
    await answer(wizard, { style: "ipa" });
    expect(starts(wizard)).toMatchObject({ og: 1.05, notes: "Dark" });
    goBack(wizard, { og: 1.05, notes: "" });
    await answer(wizard, { style: "other" });
    expect(starts(wizard).og).toBeUndefined();
  });

  it("don't replace an answer: typed, cleared, continued with, or in initialValues", async () => {
    for (const og of [1.07, undefined]) {
      const wizard = brew();
      await answer(wizard, { style: "stout" });
      goBack(wizard, { og });
      await answer(wizard, { style: "ipa" });
      expect(starts(wizard).og).toBe(og);
    }
    const continued = brew();
    await answer(continued, { style: "stout" });
    await answer(continued, { og: 1.06 });
    continued.change("style");
    await answer(continued, { style: "ipa" });
    continued.change("og");
    expect(starts(continued).og).toBe(1.06);

    const restored = brew({ initialValues: { og: 1.08, notes: undefined } });
    await answer(restored, { style: "ipa" });
    expect(starts(restored).og).toBe(1.08);
  });

  it("aren't unsaved changes until someone continues with them", async () => {
    const wizard = brew({ initialValues: { style: "stout" } });
    await answer(wizard, { style: "stout" });
    starts(wizard);
    wizard.setDraft({ og: "1.06", notes: "" });
    expect(wizard.getState().unsaved).toBe(false);
    wizard.setDraft({ og: "1.07", notes: "" });
    expect(wizard.getState().unsaved).toBe(true);
    await answer(wizard, { og: 1.06 });
    expect(wizard.getState().unsaved).toBe(true);
  });

  it("must be for the step's own fields", async () => {
    const wizard = brew({}, () => ({ style: "ipa" }));
    await answer(wizard, { style: "stout" });
    expect(() => starts(wizard)).toThrow('"style"');
  });
});

describe("createWizardTool", () => {
  it("doesn't ask for a required field in a group that's hidden", async () => {
    const onSubmit = vi.fn();
    const { tool, call } = createWizardTool({
      name: "contact",
      title: "Contact",
      steps: [{ id: "how", title: "How", fields: [
        { kind: "radio", name: "how", label: "How", options: ["Email", "Phone"] },
        { group: "Phone", showWhen: (v) => v.how === "Phone", fields: [
          { kind: "tel", name: "phone", label: "Phone number", required: true },
          { kind: "text", name: "ext", label: "Extension", required: true, showWhen: (v) => v.phone === "555" },
        ] },
      ] }],
      onSubmit,
    });
    expect((tool.inputSchema as { required: string[] }).required).toEqual([]);
    expect(await call({ how: "Email" })).toEqual({ ok: true });
    expect(await call({ how: "Phone" })).toMatchObject({ ok: false, errors: { phone: "Enter phone number." } });
    expect(await call({ how: "Phone", phone: "555" })).toMatchObject({ ok: false, errors: { ext: "Enter extension." } });
    expect(await call({ how: "Phone", phone: "556" })).toEqual({ ok: true });
  });

  it("is one tool with every step's fields, conditional steps optional", async () => {
    const onSubmit = vi.fn();
    const { tool, call } = createWizardTool(onboarding(onSubmit));
    expect(tool.name).toBe("submit_onboarding");
    expect((tool.inputSchema as { required: string[] }).required).toEqual(["name", "role"]);
    expect(await call({ name: "Biggs", role: "dev", langs: ["TypeScript"] })).toEqual({ ok: true });
    expect(onSubmit).toHaveBeenCalledWith({ name: "Biggs", role: "dev", langs: ["TypeScript"] });
  });
});
