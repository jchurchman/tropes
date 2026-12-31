import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createWizardController } from "../wizard";
import { createFormController, createFormTool, defineFormElement, type FieldSpec, type FormConfig, type TropeFormElement } from ".";

const form = (fields: FieldSpec[], more: Partial<FormConfig> = {}): FormConfig => ({ name: "x", fields, onSubmit: () => {}, ...more });
/** The message each value gets, or undefined when it's accepted. */
async function errorsFor(spec: FieldSpec, values: unknown[], more: Partial<FormConfig> = {}) {
  const out: unknown[] = [];
  for (const value of values) {
    const c = createFormController(form([spec], more));
    c.setValue(spec.name, value);
    await c.submit();
    out.push(c.getState().errors[spec.name]);
  }
  return out;
}

beforeAll(() => defineFormElement());
afterEach(() => document.body.replaceChildren());

function mount(config: FormConfig) {
  const el = document.createElement("trope-form") as TropeFormElement;
  el.config = config;
  document.body.append(el);
  return { el, input: (name: string) => el.querySelector<HTMLInputElement>(`[name="${name}"]`)! };
}

describe("native attributes", () => {
  it("reach the control", () => {
    const { input } = mount(
      form([
        { type: "text", name: "code", label: "Code", autocomplete: "one-time-code", placeholder: "ABC-123", inputMode: "numeric", readOnly: true, minLength: 2, maxLength: 7, spellcheck: false, autocapitalize: "characters" },
        { type: "textarea", name: "notes", label: "Notes", rows: 3, placeholder: "Anything else" },
        { type: "time", name: "at", label: "At", min: "09:00", max: "17:00" },
        { type: "datetime-local", name: "when", label: "When", min: "2026-01-01T09:00" },
        { type: "select", name: "country", label: "Country", autocomplete: "country", options: ["NZ"], disabled: true },
      ]),
    );
    const code = input("code");
    expect(code.getAttribute("autocomplete")).toBe("one-time-code");
    expect(code.placeholder).toBe("ABC-123");
    expect(code.inputMode).toBe("numeric");
    expect(code.readOnly).toBe(true);
    expect(code.getAttribute("maxlength")).toBe("7");
    expect(code.getAttribute("spellcheck")).toBe("false");
    expect(code.getAttribute("autocapitalize")).toBe("characters");
    expect(input("notes").placeholder).toBe("Anything else");
    expect(input("at")).toMatchObject({ type: "time", min: "09:00", max: "17:00" });
    expect(input("when")).toMatchObject({ type: "datetime-local", min: "2026-01-01T09:00" });
    expect(input("country").disabled).toBe(true);
    expect(input("country").getAttribute("autocomplete")).toBe("country");
  });

  it("suggest values from a datalist, but accept others", async () => {
    const spec: FieldSpec = { type: "text", name: "yeast", label: "Yeast", list: ["US-05", "S-04"] };
    const { el, input } = mount(form([spec]));
    const datalist = el.querySelector("datalist")!;
    expect(input("yeast").getAttribute("list")).toBe(datalist.id);
    expect([...datalist.options].map((o) => o.value)).toEqual(["US-05", "S-04"]);
    expect(await errorsFor(spec, ["Wild"])).toEqual([undefined]);
  });

  it("reject an unknown type at setup", () => {
    const old = { kind: "text", name: "a", label: "A" } as unknown as FieldSpec;
    expect(() => createFormController(form([old]))).toThrow('field "a" has no known type');
  });
});

describe("checks", () => {
  it("match a pattern against the whole value, as HTML does", async () => {
    const spec: FieldSpec = { type: "text", name: "sku", label: "SKU", pattern: "[A-Z]{2}|\\d{3}" };
    expect(await errorsFor(spec, ["AB", "123", "xAB", "ABC"])).toEqual([undefined, undefined, "Enter SKU in the right format.", "Enter SKU in the right format."]);
    expect(await errorsFor({ ...spec, patternMessage: "Two letters." }, ["x"])).toEqual(["Two letters."]);
  });

  it("reject at setup a pattern the browser couldn't use", () => {
    expect(() => createFormController(form([{ type: "text", name: "t", label: "T", pattern: "[\\w-]+" }]))).toThrow('field "t" has an invalid pattern');
  });

  it("count a number's steps from min, or from 0", async () => {
    expect(await errorsFor({ type: "number", name: "n", label: "Seats", step: 5 }, ["10", "7"])).toEqual([undefined, "Seats must go up in steps of 5."]);
    expect(await errorsFor({ type: "number", name: "n", label: "Seats", min: 1, step: 5 }, ["6", "5"])).toEqual([undefined, "Seats must go up in steps of 5, starting from 1."]);
    expect(await errorsFor({ type: "number", name: "n", label: "N", step: 0.001 }, ["1.053", "0.3", "1.0535"])).toEqual([undefined, undefined, "N must go up in steps of 0.001."]);
    expect(await errorsFor({ type: "number", name: "n", label: "N", step: "any" }, ["1.23456"])).toEqual([undefined]);
    expect(await errorsFor({ type: "number", name: "n", label: "N" }, ["1.5"])).toEqual([undefined]); // no step, no check
  });

  it("say later and earlier for dates and times", async () => {
    expect(await errorsFor({ type: "time", name: "t", label: "Start", min: "08:00", max: "18:00" }, ["07:00", "19:00"])).toEqual(["Start must be 08:00 or later.", "Start must be 18:00 or earlier."]);
  });

  it("use the browser's names for messages", async () => {
    const messages = { rangeUnderflow: () => "low", rangeOverflow: () => "high", stepMismatch: () => "step", badInput: () => "bad", patternMismatch: () => "pattern" };
    expect(await errorsFor({ type: "number", name: "n", label: "N", min: 2, max: 8, step: 2 }, ["0", "10", "3", "x"], { messages })).toEqual(["low", "high", "step", "bad"]);
    expect(await errorsFor({ type: "text", name: "t", label: "T", pattern: "a" }, ["b"], { messages })).toEqual(["pattern"]);
  });

  it("only accept a choice that's listed and not disabled, unless the form opened with it", async () => {
    const options = [{ value: "a", label: "A" }, { value: "b", label: "B", disabled: true }];
    const wrong = "Choose pick from the list.";
    for (const type of ["select", "radio"] as const) {
      expect(await errorsFor({ type, name: "p", label: "Pick", options }, ["a", "b", "c"])).toEqual([undefined, wrong, wrong]);
      expect(await errorsFor({ type, name: "p", label: "Pick", options }, ["b"], { initialValues: { p: "b" } })).toEqual([undefined]);
    }
    expect(await errorsFor({ type: "checkbox", name: "p", label: "Pick", options }, [["a"], ["a", "b"]])).toEqual([undefined, wrong]);
    const { el } = mount(form([{ type: "radio", name: "p", label: "Pick", options }]));
    expect([...el.querySelectorAll<HTMLInputElement>("input")].map((i) => i.disabled)).toEqual([false, true]);
  });
});

describe("disabled and read-only fields", () => {
  const fields: FieldSpec[] = [
    { type: "text", name: "id", label: "Id", disabled: true, required: true },
    { type: "text", name: "email", label: "Email", readOnly: true, minLength: 50 },
    { type: "text", name: "name", label: "Name" },
  ];

  it("aren't checked, and only read-only ones are submitted", async () => {
    const onSubmit = vi.fn();
    const c = createFormController(form(fields, { initialValues: { id: "7", email: "a@b.co", name: "Ana" }, onSubmit }));
    expect(await c.submit()).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({ email: "a@b.co", name: "Ana" });
  });

  it("can't be set by an agent", async () => {
    const { tool, call } = createFormTool(form(fields, { initialValues: { email: "a@b.co" } }));
    expect(Object.keys((tool.inputSchema as { properties: object }).properties)).toEqual(["name"]);
    expect(await call({ email: "x@y.z" })).toMatchObject({ ok: false, errors: { email: "This field can't be changed." } });
    expect(await call({ name: "Ana" })).toEqual({ ok: true });
  });

  it("keep a disabled field's value when a wizard step is reopened", async () => {
    const wizard = createWizardController({
      name: "x",
      title: "X",
      initialValues: { id: "7" },
      steps: [{ id: "a", title: "A", fields }],
      onSubmit: () => {},
    });
    const open = () => createFormController(wizard.stepForm(wizard.step()!, () => ({})));
    await open().submit();
    expect(wizard.getState().at).toBe("review");
    wizard.change("name");
    expect(open().getState().values.id).toBe("7");
  });
});

describe("a wizard's review", () => {
  it("shows times in the reader's own format", async () => {
    const wizard = createWizardController({
      name: "x",
      title: "X",
      initialValues: { at: "09:30", when: "2026-12-31T17:05" },
      steps: [{ id: "a", title: "A", fields: [{ type: "time", name: "at", label: "At" }, { type: "datetime-local", name: "when", label: "When" }] }],
      onSubmit: () => {},
    });
    const [at, when] = wizard.answers(wizard.step()!).map((a) => a.text);
    expect(at).toMatch(/^0?9:30/);
    expect(when).toMatch(/2026.*0?5:05|2026.*17:05/);
  });
});

describe("the agent's schema", () => {
  it("covers steps, times and disabled options", () => {
    const { tool } = createFormTool(
      form([
        { type: "number", name: "n", label: "N", step: 5 },
        { type: "number", name: "odd", label: "Odd", step: 2, min: 1 },
        { type: "time", name: "at", label: "At" },
        { type: "datetime-local", name: "when", label: "When" },
        { type: "checkbox", name: "c", label: "C", options: ["a", { value: "b", label: "B", disabled: true }] },
        { type: "checkbox", name: "ok", label: "OK" },
      ]),
    );
    const p = (tool.inputSchema as { properties: Record<string, Record<string, unknown>> }).properties;
    expect(p.n!.multipleOf).toBe(5);
    expect(p.odd!.multipleOf).toBeUndefined();
    expect("09:30").toMatch(new RegExp(p.at!.pattern as string));
    expect("2026-01-02T09:30").toMatch(new RegExp(p.when!.pattern as string));
    expect(p.c).toMatchObject({ type: "array", items: { enum: ["a"] } });
    expect(p.ok!.type).toBe("boolean");
  });
});

describe("focusing a field", () => {
  const choices: FieldSpec = { type: "radio", name: "kind", label: "Kind", required: true, options: [{ value: "a", label: "A", disabled: true }, "b", "c"] };

  it("goes to the chosen radio from the error summary, or the first that can be chosen", async () => {
    const { el } = mount(form([choices], { onSubmit: () => ({ fieldErrors: { kind: "Sold out." } }) }));
    await el.controller!.submit();
    el.querySelector<HTMLElement>(".trope-form__summary a")!.click();
    expect((document.activeElement as HTMLInputElement).value).toBe("b");
    el.controller!.setValue("kind", "c");
    await el.controller!.submit();
    el.querySelector<HTMLElement>(".trope-form__summary a")!.click();
    expect((document.activeElement as HTMLInputElement).value).toBe("c");
  });
});

describe("messages for an empty required field", () => {
  it("quote a question instead of running it into a sentence", async () => {
    expect(await errorsFor({ type: "radio", name: "a", label: "How do you claim?", required: true, options: ["x"] }, [""])).toEqual(["Answer “How do you claim?”."]);
    expect(await errorsFor({ type: "text", name: "a", label: "Name", required: true }, [""])).toEqual(["Enter name."]);
  });

  it("can be set on the field", async () => {
    const requiredMessage = "Enter the date the warranty ends.";
    expect(await errorsFor({ type: "date", name: "a", label: "Covered until", required: true, requiredMessage }, [""])).toEqual([requiredMessage]);
  });
});

describe("a group's showWhen", () => {
  it("gets numbers as numbers when it's drawn, as everywhere else", () => {
    const { el } = mount({
      ...form([]),
      fields: [{ type: "number", name: "n", label: "N" }, { legend: "G", showWhen: (v) => v.n === 5, fields: [{ type: "text", name: "t", label: "T" }] }],
    });
    el.controller!.setValue("n", "5");
    expect(el.querySelector<HTMLElement>(".trope-form__group")!.hidden).toBe(false);
  });
});
