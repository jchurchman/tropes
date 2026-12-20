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

/** A field's value as the edit form shows it: text for most, comma-separated tags, a YYYY-MM-DD date. */
function toInput(field: ResolvedField<unknown> | undefined, value: unknown): unknown {
  if (value === undefined || value === null) return field?.type === "boolean" ? false : "";
  if (Array.isArray(value)) return value.join(", ");
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (field?.type === "boolean") return Boolean(value);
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

  const names = fields.flatMap((f) => ("group" in f ? f.fields : [f])).map((f) => f.name);
  const known = (name: string) => resolved.fields.get(name);
  const initialValues = Object.fromEntries(
    names.map((name) => [name, toInput(known(name) as ResolvedField<unknown> | undefined, known(name)?.read(item) ?? (item as Values)[name])]),
  );
  const tagFields = names.filter((name) => known(name)?.type === "tags" && !config.edit?.fields);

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
