import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createWizardTool, defineWizard, defineWizardElement, type TropeWizardElement, type WizardConfig } from ".";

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

describe("createWizardTool", () => {
  it("is one tool with every step's fields, conditional steps optional", async () => {
    const onSubmit = vi.fn();
    const { tool, call } = createWizardTool(onboarding(onSubmit));
    expect(tool.name).toBe("submit_onboarding");
    expect((tool.inputSchema as { required: string[] }).required).toEqual(["name", "role"]);
    expect(await call({ name: "Biggs", role: "dev", langs: ["TypeScript"] })).toEqual({ ok: true });
    expect(onSubmit).toHaveBeenCalledWith({ name: "Biggs", role: "dev", langs: ["TypeScript"] });
  });
});
