import { firstPathKey } from "../schema/standard-schema";
import { sameValue } from "../shared/unsaved";
import {
  isCheckboxGroup,
  isGroup,
  normalizeOptions,
  resolveLabels,
  resolveMessages,
  type FieldGroup,
  type FieldSpec,
  type FormConfig,
  type FormLabels,
  type Values,
} from "./config";
import { checkOptions, createReader } from "./options";

export interface ResolvedField {
  spec: FieldSpec;
  /** The group it sits in, if any. */
  group?: FieldGroup;
}

export type SubmitStatus = "idle" | "submitting" | "success" | "error";

export interface FormState {
  /** What's in each input: strings, booleans for checkboxes, string arrays for checkbox groups. */
  values: Values;
  errors: Record<string, string>;
  /** Shown in the error summary along with the field errors. */
  formError?: string;
  status: SubmitStatus;
  /** Increases on every failed submit, so renderers know to move focus to the summary. */
  failedSubmits: number;
  /**
   * A visible field differs from its initial value, or from what was last submitted. False while
   * onSubmit runs, so the app can navigate there; true again if it fails.
   */
  unsaved: boolean;
}

export interface FormController {
  readonly config: FormConfig;
  readonly fields: readonly ResolvedField[];
  readonly labels: FormLabels;
  getState(): FormState;
  isVisible(field: ResolvedField): boolean;
  isGroupVisible(group: FieldGroup): boolean;
  setValue(name: string, value: unknown): void;
  /** Validate one field, e.g. when the person leaves it. */
  touch(name: string): void;
  /** Validate, then call onSubmit. Resolves true on success. */
  submit(): Promise<boolean>;
  /**
   * Show errors that came from elsewhere (say, a later step's submit) as if a submit had failed:
   * they fill the error summary, which takes focus, and stay until each field changes.
   */
  showErrors(errors: Record<string, string>, formError?: string): void;
  /** The values onSubmit would receive: visible fields that aren't disabled, numbers as numbers. */
  output(): Values;
  reset(): void;
  /** The Cancel button: calls the config's onCancel. */
  cancel(): void;
  subscribe(listener: (state: FormState) => void): () => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What a field holds before anyone fills it in. */
export function emptyValue(spec: FieldSpec): unknown {
  if (isCheckboxGroup(spec)) return [];
  if (spec.type === "checkbox") return false;
  return "";
}

function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "boolean") return !value;
  return value === undefined || value === null || String(value).trim() === "";
}

/** Whether a person can change the field. If not, it isn't checked: they couldn't fix it. */
export function isEditable(spec: FieldSpec): boolean {
  return !spec.disabled && !("readOnly" in spec && spec.readOnly);
}

/** Whether `n` is a whole number of steps from `base`, allowing for floating-point error. */
function onStep(n: number, step: number, base: number): boolean {
  const steps = (n - base) / step;
  return Math.abs(steps - Math.round(steps)) < 1e-9 * Math.max(1, Math.abs(steps));
}

/** The field's `pattern` as the browser reads it: the whole value has to match, with the `v` flag. */
function patternOf(spec: FieldSpec): RegExp | undefined {
  if (!("pattern" in spec) || !spec.pattern) return undefined;
  try {
    return new RegExp(`^(?:${spec.pattern})$`, "v");
  } catch (error) {
    throw new Error(`tropes/form: field "${spec.name}" has an invalid pattern (${(error as Error).message})`);
  }
}

export function flattenFields(config: FormConfig): ResolvedField[] {
  const names = new Set<string>();
  const out: ResolvedField[] = [];
  for (const item of config.fields) {
    if (isGroup(item)) checkOptions(item);
    const entries = isGroup(item) ? item.fields.map((spec) => ({ spec, group: item })) : [{ spec: item }];
    for (const entry of entries) {
      if (names.has(entry.spec.name)) throw new Error(`tropes/form: duplicate field "${entry.spec.name}"`);
      if (!/^[A-Za-z][\w-]*$/.test(entry.spec.name)) {
        throw new Error(`tropes/form: field name "${entry.spec.name}" must start with a letter and use only letters, digits, - and _`);
      }
      checkOptions(entry.spec);
      patternOf(entry.spec);
      names.add(entry.spec.name);
      out.push(entry);
    }
  }
  return out;
}

/** The values with number fields as numbers, or undefined when empty: what `onSubmit` and field callbacks get. */
export function withNumbers(specs: readonly FieldSpec[], values: Values): Values {
  const out = { ...values };
  for (const { type, name } of specs) {
    if (type === "number" && name in out) out[name] = isEmpty(out[name]) ? undefined : Number(out[name]);
  }
  return out;
}

export function createFormController(config: FormConfig): FormController {
  const fields = flattenFields(config);
  const labels = resolveLabels(config);
  const messages = resolveMessages(config);
  const listeners = new Set<(state: FormState) => void>();

  const initial = (): Values =>
    Object.fromEntries(fields.map(({ spec }) => [spec.name, config.initialValues?.[spec.name] ?? emptyValue(spec)]));

  let state: FormState = { values: initial(), errors: {}, status: "idle", failedSubmits: 0, unsaved: false };
  // What `unsaved` compares with.
  let saved = state.values;
  let saving = false;
  // Errors from the schema or onSubmit (say, "That name is taken") can't be re-checked here, so
  // they stay until that field's value changes, not just until it loses focus.
  let external = new Set<string>();

  function update(patch: Partial<FormState>) {
    state = { ...state, ...patch };
    const changed = (f: ResolvedField) => isVisible(f) && !sameValue(state.values[f.spec.name], saved[f.spec.name]);
    state.unsaved = !saving && fields.some(changed);
    for (const listener of listeners) listener(state);
  }

  const specs = fields.map((f) => f.spec);
  const reader = createReader("form", new Set(specs.map((spec) => spec.name)));
  const forCallbacks = (values: Values) => reader.values(withNumbers(specs, values));
  const shows = (part: FieldSpec | FieldGroup, values: Values) => part.showWhen?.(forCallbacks(values)) ?? true;
  function isVisible({ spec, group }: ResolvedField, current = state.values): boolean {
    return (!group || shows(group, current)) && shows(spec, current);
  }

  function check({ spec }: ResolvedField, values: Values): string | undefined {
    const value = values[spec.name];
    const label = spec.label;
    if (!isEditable(spec)) return undefined;
    if (isEmpty(value)) {
      if (!spec.required) return undefined;
      if (spec.requiredMessage !== undefined) return spec.requiredMessage;
      if (spec.type === "checkbox" && !spec.options) return messages.checkRequired(label);
      return "options" in spec ? messages.chooseRequired(label) : messages.required(label);
    }
    const text = String(value);
    switch (spec.type) {
      case "email":
        if (!EMAIL.test(text.trim())) return messages.invalidEmail;
        break;
      case "url":
        if (!/^https?:\/\/\S+\.\S+/.test(text.trim())) return messages.invalidUrl;
        break;
      case "number": {
        const n = Number(text);
        if (Number.isNaN(n)) return messages.badInput(label);
        if (spec.min !== undefined && n < spec.min) return messages.rangeUnderflow(label, spec.min);
        if (spec.max !== undefined && n > spec.max) return messages.rangeOverflow(label, spec.max);
        if (typeof spec.step === "number" && !onStep(n, spec.step, spec.min ?? 0)) return messages.stepMismatch(label, spec.step, spec.min);
        break;
      }
      case "date":
      case "time":
      case "datetime-local":
        if (spec.min && text < spec.min) return messages.rangeUnderflow(label, spec.min);
        if (spec.max && text > spec.max) return messages.rangeOverflow(label, spec.max);
        break;
      case "select":
      case "radio":
      case "checkbox": {
        if (!spec.options) break;
        const allowed = normalizeOptions(spec.options).filter((o) => !o.disabled || [initial()[spec.name]].flat().includes(o.value));
        if (![value].flat().every((v) => allowed.some((o) => o.value === String(v)))) return messages.notAnOption(label);
        break;
      }
    }
    if ("minLength" in spec && spec.minLength && text.length < spec.minLength) return messages.tooShort(label, spec.minLength);
    if ("maxLength" in spec && spec.maxLength && text.length > spec.maxLength) return messages.tooLong(label, spec.maxLength);
    if ("pattern" in spec && spec.pattern && !patternOf(spec)!.test(text)) return spec.patternMessage ?? messages.patternMismatch(label);
    if (!spec.validate) return undefined;
    const typed = forCallbacks(values);
    return spec.validate(typed[spec.name], typed);
  }

  function output(values = state.values): Values {
    const out: Values = {};
    for (const field of fields) {
      const { name, disabled } = field.spec;
      if (!disabled && isVisible(field, values)) out[name] = values[name];
    }
    return withNumbers(specs, out);
  }

  const withError = (name: string, error: string | undefined) => {
    const errors = { ...state.errors };
    if (error) errors[name] = error;
    else delete errors[name];
    return errors;
  };

  for (const item of [...config.fields, ...specs]) shows(item, state.values);
  reader.ready();

  return {
    config,
    fields,
    labels,
    getState: () => state,
    isVisible: (field) => isVisible(field),
    isGroupVisible: (group) => shows(group, state.values),
    output: () => output(),

    setValue(name, value) {
      const values = { ...state.values, [name]: value };
      // Re-check any field that's already showing an error (this one, or one that depends on
      // it, like a confirm field), so errors clear the moment they're fixed.
      let errors = state.errors;
      if (external.has(name) && value !== state.values[name]) {
        external.delete(name);
        errors = { ...errors };
        delete errors[name];
      }
      for (const field of fields) {
        if (errors[field.spec.name] === undefined || external.has(field.spec.name)) continue;
        errors = { ...errors };
        const error = isVisible(field, values) ? check(field, values) : undefined;
        if (error) errors[field.spec.name] = error;
        else delete errors[field.spec.name];
      }
      update({ values, errors });
    },

    touch(name) {
      const field = fields.find((f) => f.spec.name === name);
      if (!field || !isVisible(field) || external.has(name)) return;
      update({ errors: withError(name, check(field, state.values)) });
    },

    async submit() {
      if (state.status === "submitting") return false;
      const values = state.values;
      const errors: Record<string, string> = {};
      for (const field of fields) {
        if (!isVisible(field, values)) continue;
        const error = check(field, values);
        if (error) errors[field.spec.name] = error;
      }
      const fail = (patch: Partial<FormState>) => {
        saving = false;
        update({ formError: undefined, ...patch, status: "error", failedSubmits: state.failedSubmits + 1 });
        return false;
      };
      external = new Set();
      if (Object.keys(errors).length) return fail({ errors });

      const out = output(values);
      update({ errors: {}, formError: undefined, status: "submitting" });

      if (config.schema) {
        const result = await config.schema["~standard"].validate(out);
        if (result.issues?.length) {
          const schemaErrors: Record<string, string> = {};
          let formError: string | undefined;
          for (const issue of result.issues) {
            const key = String(firstPathKey(issue) ?? "");
            if (fields.some((f) => f.spec.name === key)) schemaErrors[key] ??= issue.message;
            else formError ??= issue.message;
          }
          external = new Set(Object.keys(schemaErrors));
          return fail({ errors: schemaErrors, formError });
        }
      }

      saving = true;
      update({});
      try {
        const result = await config.onSubmit(out);
        if (result && (result.error || (result.fieldErrors && Object.keys(result.fieldErrors).length))) {
          // An error for a field this form doesn't show still has to reach the person.
          const errors: Record<string, string> = {};
          const stray: string[] = [];
          for (const [name, message] of Object.entries(result.fieldErrors ?? {})) {
            if (fields.some((f) => f.spec.name === name && isVisible(f, values))) errors[name] = message;
            else stray.push(message);
          }
          const formError = [result.error, ...stray].filter(Boolean).join(" ") || undefined;
          external = new Set(Object.keys(errors));
          return fail({ errors, formError });
        }
        saving = false;
        saved = values;
        update({ status: "success" });
        return true;
      } catch {
        return fail({ errors: {}, formError: messages.submitFailed });
      }
    },

    showErrors(errors, formError) {
      external = new Set(Object.keys(errors));
      update({ errors: { ...errors }, formError, status: "error", failedSubmits: state.failedSubmits + 1 });
    },

    reset() {
      external = new Set();
      saved = initial();
      update({ values: saved, errors: {}, formError: undefined, status: "idle" });
    },

    cancel: () => config.onCancel?.(state.unsaved),

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
