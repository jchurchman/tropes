import type { FieldSpec, FormConfig } from "../form/config";
import { resolveLabels, type AuthConfig, type AuthValues } from "./config";

/**
 * An auth config as a form config: the fields each mode needs, with the right input types and
 * autocomplete tokens, a confirm field that must match, and your onSubmit. Auth is a preset of
 * the form trope, so it shares its validation, error summary and accessibility.
 */
export function authForm(config: AuthConfig): FormConfig {
  const labels = resolveLabels(config);
  const { mode } = config;
  const identifier = config.identifier ?? "email";
  const minLength = config.password?.minLength ?? 8;
  const creating = mode === "sign-up" || mode === "new-password";
  const mismatch = config.messages?.mismatch ?? "Passwords do not match.";

  const { password, confirmPassword }: AuthValues = config.initialValues ?? {};
  if (password !== undefined || confirmPassword !== undefined) throw new Error("tropes/auth: initialValues can't include a password");

  const fields: FieldSpec[] = [];
  if (mode !== "new-password") {
    fields.push(
      identifier === "email"
        ? // The email is the account name, so "username": password managers pair it with the password.
          { kind: "email", name: "email", label: labels.email, required: true, autocomplete: "username" }
        : { kind: "text", name: "username", label: labels.username, required: true, autocomplete: "username" },
    );
  }
  if (mode === "sign-in") {
    fields.push({ kind: "password", name: "password", label: labels.password, required: true, autocomplete: "current-password" });
    if (config.rememberMe) fields.push({ kind: "checkbox", name: "rememberMe", label: labels.rememberMe });
  }
  if (creating) {
    fields.push({
      kind: "password",
      name: "password",
      label: mode === "new-password" ? labels.newPassword : labels.password,
      required: true,
      autocomplete: "new-password",
      minLength,
      hint: `At least ${minLength} characters.`,
    });
    if (config.confirmPassword ?? true) {
      fields.push({
        kind: "password",
        name: "confirmPassword",
        label: labels.confirmPassword,
        required: true,
        autocomplete: "new-password",
        validate: (value, values) => (value === values.password ? undefined : mismatch),
      });
    }
  }

  const { mismatch: _, ...messages } = config.messages ?? {};
  return {
    name: mode,
    title: labels.submit,
    fields,
    initialValues: { ...config.initialValues },
    schema: config.schema,
    labels: { submit: labels.submit, submitting: labels.submitting },
    messages,
    onSubmit: (values) => config.onSubmit(values as AuthValues),
  };
}
