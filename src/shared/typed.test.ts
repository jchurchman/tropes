import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { defineAuth, type AuthMode, type AuthValues } from "../auth";
import { defineBoard, type TropeBoardElement } from "../board";
import { defineDetail, defineEdit, resolveDetail } from "../detail";
import { createFormController, createFormTool, defineForm, type FieldGroup, type FieldSpec, type TropeFormElement, type Values } from "../form";
import { defineListDetail, type CollectionConfig, type TropeListDetailElement } from "../list-detail";
import { createAgentTools, defineTable, type TropeTableElement } from "../table";
import { createWizardController, defineWizard } from "../wizard";

// Mostly checked by `npm run typecheck`: a `@ts-expect-error` line that compiles is itself an error.

describe("form values", () => {
  it("are typed from the fields", () => {
    defineForm({
      name: "contact",
      fields: [
        { type: "text", name: "full", label: "Full name", validate: (value) => (value === "x" ? "No." : undefined) },
        { type: "radio", name: "topic", label: "Topic", required: true, options: ["Bug", "Idea"] },
        { type: "select", name: "size", label: "Size", options: [{ value: "s", label: "Small" }] },
        { type: "number", name: "rating", label: "Rating" },
        { type: "number", name: "age", label: "Age", required: true },
        { type: "checkbox", name: "agree", label: "Agree" },
        { type: "text", name: "owner", label: "Owner", autocomplete: "name", list: ["Ana"] },
        { type: "text", name: "locked", label: "Locked", disabled: true },
        { type: "date", name: "start", label: "Start", showWhen: (v) => v.topic === "Bug" },
        { legend: "More", showWhen: (v) => v.topic === "Idea", fields: [{ type: "checkbox", name: "langs", label: "Languages", options: ["ts", "rs"] }] },
      ],
      onSubmit: (values) => {
        expectTypeOf(values).toEqualTypeOf<{
          full: string;
          topic: "Bug" | "Idea";
          size: "s" | "";
          rating: number | undefined;
          age: number;
          agree: boolean;
          owner: string;
          locked?: string;
          start?: string;
          langs?: ("ts" | "rs")[];
        }>();
        // @ts-expect-error a typo
        void values.topick;
        return { fieldErrors: { full: "Taken." } };
      },
    });
  });

  it("come from fields with the browser's own types and attributes", () => {
    const fields: FieldSpec[] = [
      { type: "text", name: "a", label: "A", autocomplete: "shipping street-address" },
      // @ts-expect-error a typo in an autocomplete token
      { type: "text", name: "a", label: "A", autocomplete: "adress-line1" },
      // @ts-expect-error not an input type tropes draws
      { type: "color", name: "a", label: "A" },
      // @ts-expect-error a textarea has no pattern
      { type: "textarea", name: "a", label: "A", pattern: "a+" },
      // @ts-expect-error a password has no suggestions
      { type: "password", name: "a", label: "A", list: ["hunter2"] },
    ];
    expect(fields).toHaveLength(5);
  });

  it("stay loose for fields made at runtime", () => {
    const fields = [] as (FieldSpec | FieldGroup)[];
    const form = defineForm({ name: "x", fields, onSubmit: (values) => void expectTypeOf(values).toEqualTypeOf<Values>() });
    createFormTool(form);
    expectTypeOf(form).toExtend<TropeFormElement["config"]>();
  });

  it("are typed across a wizard's steps, optional in conditional ones", () => {
    const wizard = defineWizard({
      name: "join",
      title: "Join",
      steps: [
        { id: "you", title: "You", fields: [{ type: "text", name: "name", label: "Name", required: true }] },
        { id: "craft", title: "Craft", showWhen: (v) => v.name !== "", fields: [{ type: "number", name: "hours", label: "Hours", required: true }] },
      ],
      onSubmit: (values) => void expectTypeOf(values).toEqualTypeOf<{ name: string; hours?: number }>(),
    });
    createWizardController(wizard);
  });
});

type Batch = { id: string; name: string; gravity: number; notes?: string };
const batches: Batch[] = [];
const shared: CollectionConfig<Batch, "strength"> = {
  name: { singular: "batch" },
  id: "id",
  fields: [{ key: "id" }, { key: "name" }, { key: "gravity", type: "number" }, { key: "strength", value: (b) => b.gravity * 131 }],
  search: ["name"],
};

describe("field keys", () => {
  it("are the item's, plus the computed ones listed", () => {
    const table = defineTable<Batch, "strength">({ ...shared, columns: ["name", "strength"], sort: { key: "gravity" } });
    expectTypeOf(table).toExtend<TropeTableElement["config"]>();
    createAgentTools({ ...table, items: batches });
    const board = defineBoard({ ...shared, title: "B", columns: [{ id: "a", label: "A" }], board: { column: "name", title: "name", meta: ["strength"] }, onMove: () => {} });
    expectTypeOf(board).toExtend<TropeBoardElement["config"]>();
    const list = defineListDetail({ ...shared, list: { title: "name", meta: ["strength"] }, detail: { fields: ["notes"] }, itemHref: () => "/" });
    expectTypeOf(list).toExtend<TropeListDetailElement["config"]>();

    // @ts-expect-error a typo in a column
    defineTable<Batch, "strength">({ ...shared, columns: ["nmae"] });
    // @ts-expect-error a typo in the sort
    defineTable<Batch, "strength">({ ...shared, sort: { key: "gravty" } });
    // @ts-expect-error a typo in the search
    defineTable<Batch, "strength">({ ...shared, search: ["nmae"] });
    // @ts-expect-error a computed field that isn't listed
    defineTable<Batch>({ name: { singular: "batch" }, id: "id", fields: [{ key: "id" }, { key: "strength", value: (b) => b.gravity }] });
    // @ts-expect-error a typo in a card's title
    defineBoard({ ...shared, title: "B", columns: [], board: { column: "name", title: "nmae" }, onMove: () => {} });
    // @ts-expect-error a typo in the detail's fields
    defineListDetail({ ...shared, list: { title: "name" }, detail: { fields: ["note"] }, itemHref: () => "/" });
    // @ts-expect-error a typo in the title
    defineDetail<Batch, "strength">({ ...shared, title: "nmae" });
  });

  it("aren't checked without an item type, but are when `items` gives one", () => {
    defineTable({ name: { singular: "x" }, id: "id", fields: [{ key: "id" }, { key: "anything" }], columns: ["anything"] });
    defineTable({ name: { singular: "x" }, items: batches, id: "id", fields: [{ key: "id" }, { key: "twice", value: (b) => b.gravity * 2 }], columns: ["twice"] });
    // @ts-expect-error a typo
    defineTable({ name: { singular: "x" }, items: batches, id: "id", fields: [{ key: "id" }], columns: ["nmae"] });
  });

  it("don't stop defineEdit from typing the item and the values", () => {
    const onSave = vi.fn();
    const config = defineDetail<Batch, "strength">({
      ...shared,
      title: "name",
      edit: defineEdit({
        fields: [{ type: "number", name: "gravity", label: "Gravity", required: true }],
        onSave: (batch, values) => {
          expectTypeOf(batch).toEqualTypeOf<Batch>();
          expectTypeOf(values).toEqualTypeOf<{ gravity: number }>();
          onSave(values);
          return { item: { ...batch, ...values } };
        },
      }),
    });
    expect(config.edit!.onSave({ id: "1", name: "Stout", gravity: 1 }, { gravity: 2 })).toEqual({ item: { id: "1", name: "Stout", gravity: 2 } });
  });
});

describe("misspellings are type errors, and errors at setup where a type can't see them", () => {
  const onSubmit = () => {};
  const setUp = (config: Parameters<typeof createFormController>[0]) => () => void createFormController(config);

  it("in a field's options", () => {
    // @ts-expect-error a typo
    const typo = defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A", requird: true }], onSubmit });
    expect(setUp(typo)).toThrow('field "a" has an unknown option "requird" for type "text"');
    // @ts-expect-error an option of another type
    const wrong = defineForm({ name: "f", fields: [{ legend: "G", fields: [{ type: "text", name: "a", label: "A", rows: 3 }] }], onSubmit });
    expect(setUp(wrong)).toThrow('unknown option "rows"');
    // @ts-expect-error a typo in a group
    const group = defineForm({ name: "f", fields: [{ legend: "G", hnt: "x", fields: [{ type: "text", name: "a", label: "A" }] }], onSubmit });
    expect(setUp(group)).toThrow('group "G" has an unknown option "hnt"');
    // @ts-expect-error a typo in a step's field
    const step = defineWizard({ name: "w", title: "W", steps: [{ id: "s", title: "S", fields: [{ type: "text", name: "a", label: "A", requird: true }] }], onSubmit });
    expect(() => createWizardController(step)).toThrow('unknown option "requird"');
    // @ts-expect-error a typo in a step
    const steps = defineWizard({ name: "w", title: "W", steps: [{ id: "s", title: "S", showWen: () => true, fields: [{ type: "text", name: "a", label: "A" }] }], onSubmit });
    expect(() => createWizardController(steps)).toThrow('step "s" has an unknown option "showWen"');
  });

  it("in names in initialValues, format and fieldErrors", () => {
    // @ts-expect-error a typo
    defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A" }], initialValues: { b: 1 }, onSubmit });
    // @ts-expect-error a typo
    defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A" }], onSubmit: () => ({ fieldErrors: { b: "No." } }) });
    // @ts-expect-error a typo
    defineWizard({ name: "w", title: "W", steps: [{ id: "s", title: "S", fields: [{ type: "text", name: "a", label: "A" }] }], initialValues: { b: 1 }, onSubmit });
    // @ts-expect-error a typo
    defineWizard({ name: "w", title: "W", steps: [{ id: "s", title: "S", fields: [{ type: "text", name: "a", label: "A" }] }], format: { b: () => "" }, onSubmit });
    // What a server sent back is taken as it is.
    const fromServer: { fieldErrors: Record<string, string> } = { fieldErrors: {} };
    defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A" }], initialValues: fromServer.fieldErrors, onSubmit: async () => fromServer });
  });

  it("in what showWhen and validate read", () => {
    const form = defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A" }, { type: "text", name: "b", label: "B", showWhen: (v) => v.aa === "x" }], onSubmit });
    expect(setUp(form)).toThrow("a callback reads values.aa, which isn't one of the fields");
    const wizard = defineWizard({
      name: "w",
      title: "W",
      steps: [
        { id: "s", title: "S", fields: [{ type: "text", name: "a", label: "A" }] },
        { id: "t", title: "T", fields: [{ type: "text", name: "b", label: "B", showWhen: (v) => v.aa === "x" }] },
      ],
      onSubmit,
    });
    expect(() => createWizardController(wizard)).toThrow("tropes/wizard: a callback reads values.aa");
  });

  it("but only logged, once, when a condition hid the read until someone was filling in the form", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const form = createFormController(
      defineForm({ name: "f", fields: [{ type: "text", name: "a", label: "A" }, { type: "text", name: "b", label: "B", showWhen: (v) => v.a === "x" && v.cc === 1 }], onSubmit }),
    );
    form.setValue("a", "x");
    form.setValue("a", "xy");
    form.setValue("a", "x");
    expect(form.isVisible(form.fields[1]!)).toBe(false);
    expect(form.isVisible(form.fields[1]!)).toBe(false);
    expect(error).toHaveBeenCalledTimes(1);
    error.mockRestore();
  });

  it("in an edit form's field names", () => {
    const onSave = () => {};
    // @ts-expect-error a typo
    const inline = defineDetail({ ...shared, title: "name", edit: { fields: [{ type: "text", name: "nmae", label: "Name" }], onSave } });
    expect(() => resolveDetail(inline)).toThrow('tropes/detail: edit has "nmae", which isn\'t one of the fields');
    // @ts-expect-error a typo in a group
    defineListDetail({ ...shared, list: { title: "name" }, itemHref: () => "/", edit: { fields: [{ legend: "G", fields: [{ type: "text", name: "nmae", label: "Name" }] }], onSave } });
    // @ts-expect-error a typo, with defineEdit
    defineDetail<Batch, "strength">({ ...shared, title: "name", edit: defineEdit({ fields: [{ type: "text", name: "nmae", label: "Name" }], onSave }) });
    // @ts-expect-error a misspelled option
    defineDetail({ ...shared, title: "name", edit: { fields: [{ type: "text", name: "name", label: "Name", requird: true }], onSave } });
  });
});

describe("an edit form in a config with a shared collection spread in", () => {
  it("knows the item and the values without defineEdit, and takes fields of its own", () => {
    const config = defineDetail({
      ...shared,
      title: "name",
      edit: {
        fields: [
          { type: "text", name: "name", label: "Name", required: true },
          { type: "number", name: "gravity", label: "Gravity", showWhen: (v) => v.name !== "" },
          { type: "text", name: "reason", label: "Why?", formOnly: true },
        ],
        onSave: (batch, values) => {
          expectTypeOf(batch).toEqualTypeOf<Batch>();
          expectTypeOf(values).toEqualTypeOf<{ name: string; reason: string; gravity?: number }>();
        },
      },
    });
    expect(() => resolveDetail(config)).not.toThrow();
    defineListDetail({
      ...shared,
      list: { title: "name" },
      itemHref: () => "/",
      edit: {
        fields: [{ type: "text", name: "name", label: "Name" }],
        onSave: (batch, values) => {
          expectTypeOf(batch).toEqualTypeOf<Batch>();
          expectTypeOf(values).toEqualTypeOf<{ name: string }>();
        },
      },
    });
  });
});

describe("auth values", () => {
  it("are the ones the mode and options ask for", () => {
    defineAuth({ mode: "sign-in", onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<{ email: string; password: string }>() });
    defineAuth({ mode: "sign-in", identifier: "username", rememberMe: true, onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<{ username: string; password: string; rememberMe: boolean }>() });
    defineAuth({ mode: "sign-up", onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<{ email: string; password: string; confirmPassword: string }>() });
    defineAuth({ mode: "new-password", confirmPassword: false, onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<{ password: string }>() });
    defineAuth({ mode: "reset", onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<{ email: string }>() });
    const mode = "sign-in" as AuthMode;
    defineAuth({ mode, onSubmit: (v) => void expectTypeOf(v).toEqualTypeOf<AuthValues>() });
    // @ts-expect-error a typo
    defineAuth({ mode: "sign-in", rememberMee: true, onSubmit: () => {} });
  });
});

describe("numbers in validate and showWhen", () => {
  it("are numbers whether prefilled or typed, and undefined when empty", async () => {
    const seen: unknown[] = [];
    const form = createFormController({
      name: "x",
      initialValues: { n: 5 },
      fields: [
        { type: "number", name: "n", label: "N", validate: (value, values) => void seen.push(value, values.n) },
        { type: "text", name: "t", label: "T", showWhen: ({ n }) => n === 6 },
        { legend: "G", showWhen: ({ n }) => n === undefined, fields: [{ type: "text", name: "g", label: "G" }] },
      ],
      onSubmit: () => {},
    });
    const visible = () => form.fields.filter((f) => form.isVisible(f)).map((f) => f.spec.name);
    await form.submit();
    expect(visible()).toEqual(["n"]);
    form.setValue("n", "6");
    await form.submit();
    expect(visible()).toEqual(["n", "t"]);
    form.setValue("n", "");
    expect(visible()).toEqual(["n", "g"]);
    expect(seen).toEqual([5, 5, 6, 6]);
    expect(form.getState().values.n).toBe(""); // what's in the input stays text
  });

  it("are numbers in a wizard too, including in what's typed but not continued with", () => {
    const seen = new Set<unknown>();
    const wizard = createWizardController({
      name: "x",
      title: "X",
      initialValues: { n: "5" },
      steps: [
        { id: "a", title: "A", fields: [{ type: "number", name: "n", label: "N" }] },
        { id: "b", title: "B", showWhen: ({ n }) => { seen.add(n); return n === 6; }, fields: [{ type: "text", name: "t", label: "T" }] },
      ],
      onSubmit: () => {},
    });
    expect(wizard.steps()).toHaveLength(1);
    wizard.setDraft({ n: "6" });
    expect(seen).toEqual(new Set([5, 6]));
  });
});
