import type { FieldSpec, FormConfig, Values } from "../form/config";
import type { ResolvedField } from "../shared/collection";
import type { ResolvedConfig } from "./config";

function specFor<Item>(field: ResolvedField<Item>): FieldSpec {
  const base = { name: field.key, label: field.label, description: field.description };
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
 * fields' types), prefilled from the item. Tags typed as comma-separated text go back to arrays
 * before `submit` sees them.
 */
export function editForm<Item>(
  resolved: ResolvedConfig<Item>,
  item: Item,
  submit: (values: Values) => ReturnType<FormConfig["onSubmit"]>,
  cancel: () => void,
): FormConfig {
  const { config, labels } = resolved;
  const derived = [
    resolved.field(config.list.title),
    ...(config.detail?.body ? [resolved.field(config.detail.body)] : []),
    ...resolved.detailFields,
  ]
    .filter((field, i, all) => field.key !== config.id && all.indexOf(field) === i)
    .map(specFor);
  const fields = config.edit?.fields ?? derived;

  const specs = fields.flatMap((f) => ("group" in f ? f.fields : [f]));
  const known = (name: string) => resolved.fields.get(name);
  const initialValues = Object.fromEntries(
    specs.map((spec) => [spec.name, toInput(spec, known(spec.name)?.read(item) ?? (item as Values)[spec.name])]),
  );
  const tagFields = specs.map((s) => s.name).filter((name) => known(name)?.type === "tags" && !config.edit?.fields);

  return {
    name: `edit_${resolved.singular}`,
    title: labels.edit,
    fields,
    initialValues,
    schema: config.edit?.schema,
    labels: { submit: labels.save },
    onSubmit: (values) => {
      const out = { ...values };
      for (const name of tagFields) {
        out[name] = String(out[name] ?? "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      }
      return submit(out);
    },
    onCancel: cancel,
  };
}
