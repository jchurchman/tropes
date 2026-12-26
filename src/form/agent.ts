import type { JsonSchema, ToolDefinition } from "../shared/agent";
import { normalizeOptions, type FieldSpec, type FormConfig } from "./config";
import { createFormController, flattenFields } from "./core";

export interface FormTool {
  tool: ToolDefinition;
  /**
   * Submit the form as an agent: the same checks, the same schema and the same onSubmit a person's
   * submit goes through. Never throws for bad input; returns what went wrong instead.
   */
  call(args: Record<string, unknown>): Promise<{ ok: true } | { ok: false; errors: Record<string, string>; error?: string }>;
}

function schemaFor(spec: FieldSpec): JsonSchema {
  const base = { description: spec.description ?? spec.hint ?? spec.label };
  const conditional = spec.showWhen ? " Only used when the form shows this field." : "";
  base.description += conditional;
  switch (spec.kind) {
    case "number":
      return { ...base, type: "number", minimum: spec.min, maximum: spec.max };
    case "checkbox":
      return { ...base, type: "boolean" };
    case "date":
      return { ...base, type: "string", format: "date", formatMinimum: spec.min, formatMaximum: spec.max };
    case "email":
      return { ...base, type: "string", format: "email" };
    case "url":
      return { ...base, type: "string", format: "uri" };
    case "select":
    case "radio":
      return { ...base, type: "string", enum: normalizeOptions(spec.options).map((o) => o.value) };
    case "checkboxes":
      return { ...base, type: "array", items: { type: "string", enum: normalizeOptions(spec.options).map((o) => o.value) } };
    case "combobox":
      return Array.isArray(spec.options) && !spec.allowCustom
        ? { ...base, type: "string", enum: normalizeOptions(spec.options).map((o) => o.value) }
        : { ...base, type: "string" };
    default:
      return {
        ...base,
        type: "string",
        minLength: spec.minLength,
        maxLength: spec.maxLength,
        pattern: spec.pattern?.source,
      };
  }
}

/** The form as a tool an agent can call: `submit_<name>`, with a JSON Schema built from the fields. */
export function createFormTool(config: FormConfig): FormTool {
  const fields = flattenFields(config);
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
        return { ok: false, errors: Object.fromEntries(unknown.map((k) => [k, "Not a field of this form."])) };
      }
      for (const { spec } of fields) {
        if (!(spec.name in args)) continue;
        let value = args[spec.name];
        if (spec.kind === "number" && typeof value === "number") value = String(value);
        if (spec.kind === "combobox" && typeof spec.options === "function" && typeof value === "string") {
          // Let the app confirm the value, as the person's list would have.
          const label = await spec.labelFor?.(value);
          controller.rememberOptions(spec.name, label === undefined ? await spec.options(value) : [{ value, label }]);
        }
        controller.setValue(spec.name, value);
      }
      const ok = await controller.submit();
      if (ok) return { ok: true };
      const { errors, formError } = controller.getState();
      return formError ? { ok: false, errors, error: formError } : { ok: false, errors };
    },
  };
}
