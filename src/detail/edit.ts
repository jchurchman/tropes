import { isCheckboxGroup, isGroup, type FieldSpec, type FormConfig, type FieldType, type Values } from "../form/config";
import type { ResolvedField } from "../shared/collection";
import { withUnlisted } from "../shared/options";
import type { ResolvedDetail } from "./config";

/** The form field for an item's field. A current value its options don't list is added, so saving keeps it. */
function specFor<Item>(field: ResolvedField<Item>, item: Item): FieldSpec {
  const base = { name: field.key, label: field.label, description: field.description };
  if (field.options && field.type !== "boolean") {
    const value = field.read(item);
    const current = value === undefined || value === null || value === "" ? [] : [value].flat().map(String);
    return { ...base, type: field.type === "tags" ? "checkbox" : "select", options: withUnlisted(field.options, current) };
  }
  switch (field.type) {
    case "longtext":
      return { ...base, type: "textarea" };
    case "number":
      return { ...base, type: "number", step: "any" };
    case "date":
      return { ...base, type: "date" };
    case "url":
    case "image":
      return { ...base, type: "url" };
    case "boolean":
      return { ...base, type: "checkbox" };
    case "tags":
      return { ...base, type: "text", hint: "Separate with commas." };
    default:
      return { ...base, type: "text" };
  }
}

/**
 * A value as the edit form's field holds it, decided by the form field's type (the item field's type
 * may be missing or different): an array for checkboxes, a boolean for a checkbox, and text for the
 * rest, with arrays comma-separated and dates as YYYY-MM-DD.
 */
function toInput(spec: FieldSpec, value: unknown): unknown {
  const empty = value === undefined || value === null;
  if (isCheckboxGroup(spec)) return empty ? [] : (Array.isArray(value) ? value : [value]).map(String);
  if (spec.type === "checkbox") return Boolean(value);
  if (empty) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (value instanceof Date) return value.toISOString().slice(...(spec.type === "time" ? [11, 16] : [0, spec.type === "datetime-local" ? 16 : 10]));
  return String(value);
}

/**
 * The form config for editing one item: the configured fields (or ones derived from the detail
 * fields' types and options), prefilled from the item. Tags typed as comma-separated text go back to arrays
 * before `submit` sees them.
 */
export function editForm<Item>(
  detail: ResolvedDetail<Item>,
  item: Item,
  submit: (values: Values) => ReturnType<FormConfig["onSubmit"]>,
  cancel: () => void,
): FormConfig {
  const { labels, edit } = detail;
  const derived = [detail.title, ...(detail.body ? [detail.body] : []), ...detail.detailFields]
    .filter((field, i, all) => field.key !== detail.id && all.indexOf(field) === i)
    .map((field) => specFor(field, item));
  // `formOnly` is ours, not the form's.
  const strip = ({ formOnly: _, ...spec }: FieldSpec & { formOnly?: true }) => spec as FieldSpec;
  const fields = edit?.fields?.map((f) => (isGroup(f) ? { ...f, fields: f.fields.map(strip) } : strip(f as FieldSpec))) ?? derived;

  const specs = fields.flatMap((f) => (isGroup(f) ? f.fields : [f]));
  const known = (name: string) => detail.fields.get(name);
  const initialValues = Object.fromEntries(
    specs.map((spec) => [spec.name, toInput(spec, known(spec.name)?.read(item) ?? (item as Values)[spec.name])]),
  );
  // Fields derived here hold text where the item holds an array or a number.
  const ofType = (type: string, input: FieldType) =>
    edit?.fields ? [] : specs.filter((s) => s.type === input && known(s.name)?.type === type).map((s) => s.name);
  const tagFields = ofType("tags", "text");
  const numberSelects = ofType("number", "select");

  return {
    name: `edit_${detail.singular}`,
    title: labels.edit,
    fields,
    initialValues,
    schema: edit?.schema,
    labels: { submit: labels.save, submitting: labels.saving },
    onSubmit: (values) => {
      const out = { ...values };
      for (const name of tagFields) {
        out[name] = String(out[name] ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      }
      for (const name of numberSelects) out[name] = out[name] ? Number(out[name]) : undefined;
      return submit(out);
    },
    onCancel: cancel,
  };
}
