import type { JsonSchema, ToolDefinition } from "../shared/agent";
import { normalizeOptions, type FieldSpec, type FormConfig, type NumberField, type Option } from "./config";
import { createFormController, flattenFields, isEditable } from "./core";

export interface FormTool {
  tool: ToolDefinition;
  /**
   * Submit the form as an agent: the same checks, the same schema and the same onSubmit a person's
   * submit goes through. Never throws for bad input; returns what went wrong instead.
   */
  call(args: Record<string, unknown>): Promise<{ ok: true } | { ok: false; errors: Record<string, string>; error?: string }>;
}

const choices = (options: readonly (Option | string)[]) => normalizeOptions(options).filter((o) => !o.disabled).map((o) => o.value);

/** JSON Schema counts from 0, so a step counted from another `min` can't be said this way. */
function multipleOf({ step, min = 0 }: NumberField): number | undefined {
  return typeof step === "number" && min % step === 0 ? step : undefined;
}

function schemaFor(spec: FieldSpec): JsonSchema {
  const base = { description: spec.description ?? spec.hint ?? spec.label };
  const conditional = spec.showWhen ? " Only used when the form shows this field." : "";
  base.description += conditional;
  switch (spec.type) {
    case "number":
      return { ...base, type: "number", minimum: spec.min, maximum: spec.max, multipleOf: multipleOf(spec) };
    case "checkbox":
      return spec.options ? { ...base, type: "array", items: { type: "string", enum: choices(spec.options) } } : { ...base, type: "boolean" };
    case "time":
      return { ...base, type: "string", pattern: "^\\d{2}:\\d{2}(:\\d{2})?$" };
    case "datetime-local":
      return { ...base, type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(:\\d{2})?$" };
    case "date":
      return { ...base, type: "string", format: "date", formatMinimum: spec.min, formatMaximum: spec.max };
    case "email":
      return { ...base, type: "string", format: "email" };
    case "url":
      return { ...base, type: "string", format: "uri" };
    case "select":
    case "radio":
      return { ...base, type: "string", enum: choices(spec.options) };
    default:
      return {
        ...base,
        type: "string",
        minLength: spec.minLength,
        maxLength: spec.maxLength,
        pattern: "pattern" in spec && spec.pattern ? `^(?:${spec.pattern})$` : undefined,
        examples: "list" in spec ? spec.list : undefined,
      };
  }
}

/** The form as a tool an agent can call: `submit_<name>`, with a JSON Schema built from the fields. */
export function createFormTool(config: FormConfig): FormTool {
  const all = flattenFields(config);
  const fields = all.filter((f) => isEditable(f.spec));
  const name = `submit_${config.name.replace(/[^A-Za-z0-9]+/g, "_").toLowerCase()}`;
  const required = fields.filter((f) => f.spec.required && !f.spec.showWhen && !f.group?.showWhen).map((f) => f.spec.name);

  const tool: ToolDefinition = {
    name,
    description:
      (config.description ?? config.title ?? `Submit the ${config.name} form.`) +
      " Returns { ok: true }, or { ok: false, errors } with a message per field to fix and resubmit.",
    inputSchema: {
      type: "object",
      properties: Object.fromEntries(fields.map((f) => [f.spec.name, schemaFor(f.spec)])),
      required,
      additionalProperties: false,
    },
  };

  return {
    tool,
    async call(args) {
      const controller = createFormController(config);
      const unknown = Object.keys(args).filter((key) => !fields.some((f) => f.spec.name === key));
      if (unknown.length) {
        const why = (key: string) => (all.some((f) => f.spec.name === key) ? "This field can't be changed." : "Not a field of this form.");
        return { ok: false, errors: Object.fromEntries(unknown.map((k) => [k, why(k)])) };
      }
      for (const { spec } of fields) {
        if (!(spec.name in args)) continue;
        let value = args[spec.name];
        if (spec.type === "number" && typeof value === "number") value = String(value);
        controller.setValue(spec.name, value);
      }
      const ok = await controller.submit();
      if (ok) return { ok: true };
      const { errors, formError } = controller.getState();
      return formError ? { ok: false, errors, error: formError } : { ok: false, errors };
    },
  };
}
