import { firstPathKey } from "../schema/standard-schema";
import {
  resolveLabels,
  resolveMessages,
  type AuthConfig,
  type AuthLabels,
  type AuthValues,
  type FieldName,
} from "./config";

export type FieldKind = "text" | "email" | "password" | "checkbox";

export interface FieldSpec {
  name: FieldName;
  kind: FieldKind;
  label: string;
  autocomplete: string;
  required: boolean;
  minLength?: number;
}

export type SubmitStatus = "idle" | "submitting" | "success" | "error";

export interface AuthState {
  values: AuthValues;
  errors: Partial<Record<FieldName, string>>;
  formError?: string;
  status: SubmitStatus;
}

export interface AuthController {
  readonly config: AuthConfig;
  readonly fields: readonly FieldSpec[];
  readonly labels: AuthLabels;
  getState(): AuthState;
  setValue(name: FieldName, value: string | boolean): void;
  /** Validate one field, e.g. when the user leaves it. */
  touch(name: FieldName): void;
  /** Validate everything and call onSubmit if valid. Resolves true on success. */
  submit(): Promise<boolean>;
  subscribe(listener: (state: AuthState) => void): () => void;
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function deriveFields(config: AuthConfig): FieldSpec[] {
  const labels = resolveLabels(config);
  const identifier = config.identifier ?? "email";
  const fields: FieldSpec[] = [
    {
      name: identifier,
      kind: identifier === "email" ? "email" : "text",
      label: labels[identifier],
      autocomplete: identifier,
      required: true,
    },
  ];

  if (config.mode === "sign-in") {
    fields.push({
      name: "password",
      kind: "password",
      label: labels.password,
      autocomplete: "current-password",
      required: true,
    });
    if (config.rememberMe) {
      fields.push({
        name: "rememberMe",
        kind: "checkbox",
        label: labels.rememberMe,
        autocomplete: "off",
        required: false,
      });
    }
  }

  if (config.mode === "sign-up") {
    const minLength = config.password?.minLength ?? 8;
    fields.push({
      name: "password",
      kind: "password",
      label: labels.password,
      autocomplete: "new-password",
      required: true,
      minLength,
    });
    if (config.confirmPassword ?? true) {
      fields.push({
        name: "confirmPassword",
        kind: "password",
        label: labels.confirmPassword,
        autocomplete: "new-password",
        required: true,
      });
    }
  }

  return fields;
}

export function createAuthController(config: AuthConfig): AuthController {
  const fields = deriveFields(config);
  const labels = resolveLabels(config);
  const messages = resolveMessages(config);
  const listeners = new Set<(state: AuthState) => void>();

  let state: AuthState = {
    values: Object.fromEntries(
      fields.map((f) => [f.name, f.kind === "checkbox" ? false : ""]),
    ),
    errors: {},
    status: "idle",
  };

  function update(patch: Partial<AuthState>) {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  }

  function checkField(field: FieldSpec, values: AuthValues): string | undefined {
    const value = values[field.name];
    if (field.kind === "checkbox") return undefined;
    const text = typeof value === "string" ? value : "";
    if (field.required && text.trim() === "") return messages.required(field.label);
    if (field.kind === "email" && !EMAIL_SHAPE.test(text)) return messages.invalidEmail;
    if (field.minLength && text.length < field.minLength) {
      return messages.tooShort(field.label, field.minLength);
    }
    if (field.name === "confirmPassword" && text !== values.password) return messages.mismatch;
    return undefined;
  }

  function withError(name: FieldName, error: string | undefined) {
    const errors = { ...state.errors };
    if (error) errors[name] = error;
    else delete errors[name];
    return errors;
  }

  async function runSchema(values: AuthValues) {
    if (!config.schema) return { errors: {}, formError: undefined };
    const result = await config.schema["~standard"].validate(values);
    const errors: Partial<Record<FieldName, string>> = {};
    let formError: string | undefined;
    for (const issue of result.issues ?? []) {
      const key = firstPathKey(issue);
      const field = fields.find((f) => f.name === key);
      if (field) errors[field.name] ??= issue.message;
      else formError ??= issue.message;
    }
    return { errors, formError };
  }

  return {
    config,
    fields,
    labels,
    getState: () => state,

    setValue(name, value) {
      const values = { ...state.values, [name]: value };
      // Re-check a field only once it is already showing an error, so errors clear as you fix them.
      const field = fields.find((f) => f.name === name);
      let errors = state.errors;
      if (field && state.errors[name]) errors = withError(name, checkField(field, values));
      // Editing the password can fix or break the confirm match.
      const confirm = fields.find((f) => f.name === "confirmPassword");
      if (name === "password" && confirm && state.errors.confirmPassword) {
        errors = { ...errors };
        const e = checkField(confirm, values);
        if (e) errors.confirmPassword = e;
        else delete errors.confirmPassword;
      }
      update({ values, errors });
    },

    touch(name) {
      const field = fields.find((f) => f.name === name);
      if (!field) return;
      update({ errors: withError(name, checkField(field, state.values)) });
    },

    async submit() {
      if (state.status === "submitting") return false;
      const values = state.values;

      const errors: Partial<Record<FieldName, string>> = {};
      for (const field of fields) {
        const error = checkField(field, values);
        if (error) errors[field.name] = error;
      }
      if (Object.keys(errors).length > 0) {
        update({ errors, formError: undefined, status: "error" });
        return false;
      }

      update({ errors: {}, formError: undefined, status: "submitting" });

      const schema = await runSchema(values);
      if (Object.keys(schema.errors).length > 0 || schema.formError) {
        update({ errors: schema.errors, formError: schema.formError, status: "error" });
        return false;
      }

      try {
        const result = await config.onSubmit(values);
        if (result && (result.error || result.fieldErrors)) {
          update({
            errors: result.fieldErrors ?? {},
            formError: result.error,
            status: "error",
          });
          return false;
        }
        update({ status: "success" });
        return true;
      } catch {
        update({ formError: messages.submitFailed, status: "error" });
        return false;
      }
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
