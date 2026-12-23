import type { FieldSpec, FormConfig, Values } from "../form/config";
import type { ResolvedField } from "../shared/collection";
import { withUnlisted } from "../shared/options";
import type { ResolvedDetail } from "./config";

/** The form field for an item's field. A current value its options don't list is added, so saving keeps it. */
function specFor<Item>(field: ResolvedField<Item>, item: Item): FieldSpec {
  const base = { name: field.key, label: field.label, description: field.description };
  if (field.options && field.type !== "boolean") {
    const value = field.read(item);
    const current = value === undefined || value === null || value === "" ? [] : [value].flat().map(String);
    return { ...base, kind: field.type === "tags" ? "checkboxes" : "select", options: withUnlisted(field.options, current) };
  }
  switch (field.type) {
    case "longtext":
      return { ...base, kind: "textarea" };
    case "number":
      return { ...base, kind: "number" };
    case "date":
      return { ...base, kind: "date" };
    case "url":
    case "image":
      return { ...base, kind: "url" };
    case "boolean":
      return { ...base, kind: "checkbox" };
    case "tags":
      return { ...base, kind: "text", hint: "Separate with commas." };
    default:
      return { ...base, kind: "text" };
  }
}

/**
 * A value as the edit form's field holds it, decided by the form field's kind (the item field's type
 * may be missing or different): an array for checkboxes, a boolean for a checkbox, and text for the
 * rest, with arrays comma-separated and dates as YYYY-MM-DD.
 */
function toInput(spec: FieldSpec, value: unknown): unknown {
  const empty = value === undefined || value === null;
  if (spec.kind === "checkboxes") return empty ? [] : (Array.isArray(value) ? value : [value]).map(String);
  if (spec.kind === "checkbox") return Boolean(value);
  if (empty) return "";
  if (Array.isArray(value)) return value.join(", ");
  if (value instanceof Date) return value.toISOString().slice(0, 10);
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
  const fields = edit?.fields ?? derived;

  const specs = fields.flatMap((f) => ("group" in f ? f.fields : [f]));
  const known = (name: string) => detail.fields.get(name);
  const initialValues = Object.fromEntries(
    specs.map((spec) => [spec.name, toInput(spec, known(spec.name)?.read(item) ?? (item as Values)[spec.name])]),
  );
  // Fields derived here hold text where the item holds an array or a number.
  const ofType = (type: string, kind: string) =>
    edit?.fields ? [] : specs.filter((s) => s.kind === kind && known(s.name)?.type === type).map((s) => s.name);
  const tagFields = ofType("tags", "text");
  const numberSelects = ofType("number", "select");

  return {
    name: `edit_${detail.singular}`,
    title: labels.edit,
    fields,
    initialValues,
    schema: edit?.schema,
    labels: { submit: labels.save },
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
