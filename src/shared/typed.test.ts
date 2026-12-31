import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { defineBoard, type TropeBoardElement } from "../board";
import { defineDetail, defineEdit } from "../detail";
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
