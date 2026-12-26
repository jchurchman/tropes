import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createFormController,
  createFormTool,
  defineForm,
  defineFormElement,
  type ComboboxField,
  type FormConfig,
  type TropeFormElement,
} from ".";

const contact = (onSubmit: FormConfig["onSubmit"] = () => {}) =>
  defineForm({
    name: "contact",
    title: "Contact us",
    description: "Send a message to the team.",
    fields: [
      { kind: "text", name: "fullName", label: "Full name", required: true, autocomplete: "name" },
      { kind: "email", name: "email", label: "Email", required: true, hint: "We'll only use this to reply." },
      { kind: "radio", name: "topic", label: "Topic", required: true, options: ["Bug", "Idea", "Other"] },
      { kind: "text", name: "other", label: "Which topic?", required: true, showWhen: (v) => v.topic === "Other" },
      { kind: "number", name: "rating", label: "Rating", min: 1, max: 5 },
      {
        group: "Your ship",
        fields: [
          { kind: "combobox", name: "ship", label: "Ship", options: [{ value: "xwing", label: "X-wing" }, { value: "ywing", label: "Y-wing" }] },
        ],
      },
      { kind: "checkbox", name: "agree", label: "I agree to the terms", required: true },
    ],
    onSubmit,
  });

describe("messages", () => {
  it("fit labels into sentences", async () => {
    const { inSentence } = await import("./config");
    expect(inSentence("Full name")).toBe("full name");
    expect(inSentence("ID number")).toBe("ID number");
    expect(inSentence("Which topic?")).toBe("which topic");
  });
});

describe("form core", () => {
  it("validates visible fields, skips hidden ones, and submits typed values", async () => {
    const onSubmit = vi.fn();
    const c = createFormController(contact(onSubmit));
    expect(await c.submit()).toBe(false);
    expect(Object.keys(c.getState().errors)).toEqual(["fullName", "email", "topic", "agree"]);
    expect(c.getState().errors.topic).toBe("Choose topic.");

    c.setValue("fullName", "Wedge Antilles");
    c.setValue("email", "wedge@rogue.squadron");
    c.setValue("topic", "Idea");
    c.setValue("rating", "5");
    c.setValue("ship", "xwing");
    c.setValue("agree", true);
    expect(c.getState().errors).toEqual({}); // errors clear as they're fixed
    expect(await c.submit()).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({
      fullName: "Wedge Antilles",
      email: "wedge@rogue.squadron",
      topic: "Idea",
      rating: 5,
      ship: "xwing",
      agree: true,
    });
  });

  it("validates a conditional field only while it's shown", async () => {
    const c = createFormController(contact());
    c.setValue("topic", "Other");
    await c.submit();
    expect(c.getState().errors.other).toBe("Enter which topic.");
    c.setValue("topic", "Bug");
    expect(c.getState().errors.other).toBeUndefined();
  });

  it("checks numbers and combobox values", async () => {
    const c = createFormController(contact());
    c.setValue("rating", "9");
    c.setValue("ship", "TIE fighter");
    await c.submit();
    expect(c.getState().errors.rating).toBe("Rating must be 5 or less.");
    expect(c.getState().errors.ship).toBe("Choose ship from the list.");
  });

  it("keeps onSubmit's errors through a blur, and drops them when the value changes", async () => {
    const c = createFormController(contact(() => ({ fieldErrors: { email: "Already registered." } })));
    for (const [k, v] of Object.entries({ fullName: "A", email: "a@b.co", topic: "Bug", agree: true })) c.setValue(k, v);
    await c.submit();
    c.touch("email"); // focus moving to the error summary blurs the field
    expect(c.getState().errors.email).toBe("Already registered.");
    c.setValue("fullName", "B"); // another field changing doesn't clear it
    expect(c.getState().errors.email).toBe("Already registered.");
    c.setValue("email", "c@d.co");
    expect(c.getState().errors.email).toBeUndefined();
  });

  it("shows onSubmit's errors and counts failed submits", async () => {
    const c = createFormController(contact(() => ({ error: "Try later.", fieldErrors: { email: "Unknown address." } })));
    for (const [k, v] of Object.entries({ fullName: "A", email: "a@b.co", topic: "Bug", agree: true })) c.setValue(k, v);
    await c.submit();
    expect(c.getState()).toMatchObject({ formError: "Try later.", errors: { email: "Unknown address." }, failedSubmits: 1 });
  });
});

describe("<trope-form>", () => {
  beforeAll(() => defineFormElement());
  afterEach(() => document.body.replaceChildren());

  function mount(config = contact()) {
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = config;
    document.body.append(el);
    return el;
  }
  const byName = (el: HTMLElement, name: string) => el.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  const described = (input: Element) =>
    (input.getAttribute("aria-describedby") ?? "").split(" ").filter(Boolean).map((id) => document.getElementById(id)?.textContent);

  it("labels every control, marks optional fields in words, and links hints", () => {
    const el = mount();
    for (const input of el.querySelectorAll<HTMLInputElement>("input:not([type=radio])")) {
      expect(input.labels?.length, input.name).toBe(1);
    }
    expect(el.querySelector(`label[for="${byName(el, "rating").id}"]`)?.textContent).toBe("Rating (optional)");
    expect(described(byName(el, "email"))).toEqual(["We'll only use this to reply."]);
    expect(byName(el, "fullName").getAttribute("autocomplete")).toBe("name");
    expect(byName(el, "rating").inputMode).toBe("numeric");
  });

  it("puts radio options in a fieldset with a legend, and groups in a fieldset", () => {
    const el = mount();
    const radios = byName(el, "topic").closest("fieldset")!;
    expect(radios.querySelector("legend")?.textContent).toBe("Topic");
    expect(radios.querySelectorAll("input[type=radio]")).toHaveLength(3);
    expect(byName(el, "ship").closest("fieldset.trope-form__group")?.querySelector("legend")?.textContent).toBe("Your ship");
  });

  it("never uses a positive tabindex", () => {
    const el = mount();
    const positive = [...el.querySelectorAll("[tabindex]")].filter((n) => Number(n.getAttribute("tabindex")) > 0);
    expect(positive).toEqual([]);
  });

  it("on a failed submit, focuses an error summary whose links focus each field", async () => {
    const el = mount();
    el.querySelector<HTMLButtonElement>("button[type=submit]")!.click();
    await vi.waitFor(() => expect(document.activeElement?.className).toBe("trope-form__summary"));
    const links = [...el.querySelectorAll<HTMLAnchorElement>(".trope-form__summary a")];
    expect(links.map((a) => a.textContent)).toEqual(["Enter full name.", "Enter email.", "Choose topic.", "Select “I agree to the terms” to continue."]);
    links[1]!.click();
    expect(document.activeElement).toBe(byName(el, "email"));
    expect(byName(el, "email").getAttribute("aria-invalid")).toBe("true");
    expect(described(byName(el, "email"))).toEqual(["We'll only use this to reply.", "Error: Enter email."]);
    // The radio group is described as a whole, from its fieldset.
    expect(described(byName(el, "topic").closest("fieldset")!)).toEqual(["Error: Choose topic."]);
  });

  it("reveals a conditional field right after choosing the option that shows it", () => {
    const el = mount();
    const other = byName(el, "other").closest(".trope-form__field") as HTMLElement;
    expect(other.hidden).toBe(true);
    expect(other.inert).toBe(true); // unfocusable even if page CSS overrides [hidden]
    const radio = el.querySelector<HTMLInputElement>('input[name=topic][value="Other"]')!;
    radio.checked = true;
    radio.dispatchEvent(new Event("change"));
    expect(other.hidden).toBe(false);
    expect(other.inert).toBe(false);
  });
});

describe("combobox keyboard", () => {
  beforeAll(() => defineFormElement());
  afterEach(() => document.body.replaceChildren());

  it("opens with ArrowDown, moves with aria-activedescendant, picks with Enter without submitting", async () => {
    const onSubmit = vi.fn();
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = contact(onSubmit);
    document.body.append(el);
    const input = el.querySelector<HTMLInputElement>("input[role=combobox]")!;
    const listbox = document.getElementById(input.getAttribute("aria-controls")!)!;
    expect(listbox.getAttribute("role")).toBe("listbox");
    expect(input.getAttribute("aria-expanded")).toBe("false");

    input.focus();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    await vi.waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toBe("X-wing");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toBe("Y-wing");

    const enter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(true);
    expect(input.value).toBe("Y-wing");
    expect(el.controller!.getState().values.ship).toBe("ywing");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(input);
  });

  it("announces the number of matches and closes on Escape", async () => {
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = contact();
    document.body.append(el);
    const input = el.querySelector<HTMLInputElement>("input[role=combobox]")!;
    input.value = "x";
    input.dispatchEvent(new Event("input"));
    await vi.waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    expect(el.querySelector(".trope-combobox [role=status]")?.textContent).toBe("1 result available");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("a combobox that looks its options up", () => {
  beforeAll(() => defineFormElement());
  afterEach(() => document.body.replaceChildren());

  const people = [{ value: "7", label: "Ana" }, { value: "8", label: "Ben" }];
  const search = async (query: string) => people.filter((p) => p.label.toLowerCase().includes(query.toLowerCase()));
  const task = (extra: Partial<ComboboxField> = {}, initialValues: Record<string, unknown> | undefined = { owner: "7" }): FormConfig => ({
    name: "task",
    fields: [{ kind: "combobox", name: "owner", label: "Owner", required: true, options: search, ...extra }],
    initialValues,
    onSubmit: () => {},
  });
  function mount(config: FormConfig) {
    const el = document.createElement("trope-form") as TropeFormElement;
    el.config = config;
    document.body.append(el);
    return { el, input: el.querySelector<HTMLInputElement>("input[role=combobox]")! };
  }
  const type = (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event("input"));
  };

  it("accepts the value the form opened with, but still checks a changed one", async () => {
    const c = createFormController(task());
    expect(await c.submit()).toBe(true);
    c.setValue("owner", "nobody");
    expect(await c.submit()).toBe(false);
    expect(c.getState().errors.owner).toBe("Choose owner from the list.");
    c.setValue("owner", "7");
    expect(await c.submit()).toBe(true);
    // With a fixed list, everything it can be is known.
    expect(await createFormController(task({ options: [people[1]!] })).submit()).toBe(false);
  });

  it("shows the label labelFor gives, at once or later", async () => {
    expect(mount(task({ labelFor: () => "Ana" })).input.value).toBe("Ana");
    const labelFor = vi.fn(async () => "Ana");
    const { el, input } = mount(task({ labelFor }));
    expect(input.value).toBe("7");
    input.focus(); // the label still replaces the stored value: nothing has been typed
    await vi.waitFor(() => expect(input.value).toBe("Ana"));
    expect(labelFor).toHaveBeenCalledExactlyOnceWith("7");
    expect(el.controller!.getState()).toMatchObject({ values: { owner: "7" }, unsaved: false });
    // Typing it back counts as picking it.
    type(input, "An");
    type(input, "Ana");
    expect(el.controller!.getState().values.owner).toBe("7");
  });

  it("never replaces what's been typed with a late label", async () => {
    let answer = (_: string) => {};
    const { el, input } = mount(task({ labelFor: () => new Promise<string>((resolve) => (answer = resolve)) }));
    input.focus();
    type(input, "Be");
    answer("Ana");
    await new Promise((r) => setTimeout(r));
    expect(input.value).toBe("Be");
    input.blur();
    el.controller!.touch("owner");
    expect(input.value).toBe("Be");
  });

  it("keeps the stored value when there's no label", async () => {
    const fails = [() => undefined, async () => undefined, () => Promise.reject(new Error("offline")), () => { throw new Error("no"); }];
    for (const labelFor of fails) {
      const { el, input } = mount(task({ labelFor }));
      await new Promise((r) => setTimeout(r));
      expect(input.value).toBe("7");
      expect(await el.controller!.submit()).toBe(true);
    }
  });

  it("only asks when it has to", () => {
    const labelFor = vi.fn(() => "Ana");
    mount(task({ labelFor }, {}));
    mount(task({ labelFor, options: people }));
    expect(labelFor).not.toHaveBeenCalled();
  });

  it("lets an agent use a stored value the search can't find", async () => {
    const ask = (extra: Partial<ComboboxField>, owner: string) => createFormTool(task(extra, {})).call({ owner });
    expect(await ask({}, "7")).toMatchObject({ ok: false });
    const labelFor = async (value: string) => people.find((p) => p.value === value)?.label;
    expect(await ask({ labelFor }, "7")).toEqual({ ok: true });
    expect(await ask({ labelFor }, "9")).toMatchObject({ ok: false, errors: { owner: "Choose owner from the list." } });
  });
});

describe("form agent tool", () => {
  it("describes the form as submit_<name> with a schema from the fields", () => {
    const { tool } = createFormTool(contact());
    expect(tool.name).toBe("submit_contact");
    const schema = tool.inputSchema as { properties: Record<string, Record<string, unknown>>; required: string[] };
    expect(schema.required).toEqual(["fullName", "email", "topic", "agree"]);
    expect(schema.properties.topic).toMatchObject({ type: "string", enum: ["Bug", "Idea", "Other"] });
    expect(schema.properties.rating).toMatchObject({ type: "number", minimum: 1, maximum: 5 });
    expect(schema.properties.ship).toMatchObject({ enum: ["xwing", "ywing"] });
  });

  it("runs the same validation and onSubmit as a person's submit", async () => {
    const onSubmit = vi.fn();
    const { call } = createFormTool(contact(onSubmit));
    expect(await call({ fullName: "Biggs", email: "nope", topic: "Bug", agree: true })).toEqual({
      ok: false,
      errors: { email: "Enter an email address like name@example.com." },
    });
    expect(await call({ fullName: "Biggs", email: "biggs@red.squadron", topic: "Bug", agree: true, rating: 4 })).toEqual({ ok: true });
    expect(onSubmit).toHaveBeenLastCalledWith(expect.objectContaining({ rating: 4, fullName: "Biggs" }));
    expect(await call({ shoeSize: 9 })).toMatchObject({ ok: false, errors: { shoeSize: "Not a field of this form." } });
  });
});
