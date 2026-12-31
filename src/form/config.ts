import type { StandardSchemaV1 } from "../schema/standard-schema";
import type { Option } from "../shared/options";
import type { FieldNames, Fields, KnownOptions, ValuesOf } from "./values";

export { normalizeOptions, type Option } from "../shared/options";

export type Values = Record<string, unknown>;

/** The browser's own attributes, by their DOM names and types. */
type Attributes<Element, Name extends keyof Element> = Partial<Pick<Element, Name>>;

type TextAttributes = "autocomplete" | "placeholder" | "readOnly" | "minLength" | "maxLength" | "inputMode" | "spellcheck" | "autocapitalize";

interface FieldBase {
  /** Key in the submitted values. Must be unique, and safe in an HTML id. */
  name: string;
  label: string;
  /** Help text under the label, read out with the field. */
  hint?: string;
  required?: boolean;
  /** Shown when a required field is empty. Default: `messages`, worded from the label. */
  requiredMessage?: string;
  /** As in HTML, a disabled field can't be focused, and isn't checked or submitted. */
  disabled?: boolean;
  /** Explains the field to agents. Defaults to the hint. */
  description?: string;
  /** Show the field only when this returns true. Hidden fields aren't validated or submitted. */
  showWhen?: (values: Values) => boolean;
  /** Extra check after the built-in ones. Return an error message, or nothing. */
  validate?: (value: unknown, values: Values) => string | undefined;
}

interface InputField extends FieldBase, Attributes<HTMLInputElement, TextAttributes | "pattern"> {
  /** Shown when `pattern` doesn't match. */
  patternMessage?: string;
}

export interface TextField extends InputField {
  type: "text" | "email" | "url" | "tel";
  /** Suggestions, offered in a native `<datalist>`. Other values are still accepted. */
  list?: readonly string[];
}

export interface PasswordField extends InputField {
  type: "password";
}

export interface TextareaField extends FieldBase, Attributes<HTMLTextAreaElement, TextAttributes | "rows"> {
  type: "textarea";
}

/** `min`, `max` and `step` are numbers here, where the DOM has them as text. */
export interface NumberField extends FieldBase, Attributes<HTMLInputElement, "autocomplete" | "placeholder" | "readOnly" | "inputMode"> {
  type: "number";
  min?: number;
  max?: number;
  /** Values must be this far apart, counted from `min` or 0. Default "any": no check. */
  step?: number | "any";
}

/** `min` and `max` are written as the value is: "2026-12-31", "09:30" or "2026-12-31T09:30". */
export interface DateField extends FieldBase, Attributes<HTMLInputElement, "autocomplete" | "readOnly" | "min" | "max"> {
  type: "date" | "time" | "datetime-local";
}

export interface ChoiceField extends FieldBase, Attributes<HTMLSelectElement, "autocomplete"> {
  type: "select" | "radio";
  options: readonly (Option | string)[];
}

/** One checkbox: its value is a boolean. */
export interface CheckboxField extends FieldBase {
  type: "checkbox";
  options?: undefined;
}

/** A checkbox with `options` is a group: its value is an array of those checked. */
export interface CheckboxGroupField extends FieldBase {
  type: "checkbox";
  options: readonly (Option | string)[];
}

export type FieldSpec =
  | TextField
  | PasswordField
  | TextareaField
  | NumberField
  | DateField
  | ChoiceField
  | CheckboxField
  | CheckboxGroupField;

export type FieldType = FieldSpec["type"];

/** Fields grouped under a heading, drawn as a <fieldset> with a <legend>. */
export interface FieldGroup {
  legend: string;
  hint?: string;
  fields: readonly FieldSpec[];
  showWhen?: (values: Values) => boolean;
}

export interface SubmitResult {
  /** Shown in the error summary at the top. */
  error?: string;
  fieldErrors?: Record<string, string>;
}

/** A result whose `fieldErrors` can only name these fields. */
export type SubmitResultFor<Name extends string> = Omit<SubmitResult, "fieldErrors"> & { fieldErrors?: { [K in Name]?: string } };

export interface FormLabels {
  submit: string;
  submitting: string;
  cancel: string;
  /** The empty first choice in a select. */
  choose: string;
  /** Read before each error message, for screen readers. */
  errorPrefix: string;
  required: string;
  optional: string;
  summaryTitle: string;
}

/** Named after the browser's `ValidityState` where it has the same check. */
export interface FormMessages {
  required: (label: string) => string;
  chooseRequired: (label: string) => string;
  /** A required single checkbox, such as agreeing to terms. */
  checkRequired: (label: string) => string;
  invalidEmail: string;
  invalidUrl: string;
  badInput: (label: string) => string;
  tooShort: (label: string, min: number) => string;
  tooLong: (label: string, max: number) => string;
  /** `min` is text for a date or time. */
  rangeUnderflow: (label: string, min: number | string) => string;
  rangeOverflow: (label: string, max: number | string) => string;
  stepMismatch: (label: string, step: number, min?: number) => string;
  patternMismatch: (label: string) => string;
  notAnOption: (label: string) => string;
  submitFailed: string;
}

export interface FormConfig {
  /** Short machine name, e.g. "contact". Names the agent tool: submit_contact. */
  name: string;
  /** What the form does, for agents (and as the form's accessible description if `title` is unset). */
  description?: string;
  /** Accessible name for the form. Usually the page's heading text. */
  title?: string;
  fields: (FieldSpec | FieldGroup)[];
  initialValues?: Values;
  /** Which fields carry a visible marker. Default "optional": most fields are required, so mark the exceptions. */
  mark?: "required" | "optional";
  /** Any Standard Schema, run over all values after the built-in checks pass. */
  schema?: StandardSchemaV1;
  onSubmit: (values: Values) => void | SubmitResult | Promise<void | SubmitResult>;
  /** Adds a Cancel button. `unsaved` says whether there are changes, so you can ask before dropping them. */
  onCancel?: (unsaved: boolean) => void;
  /** Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener. */
  onUnsaved?: (unsaved: boolean) => void;
  labels?: Partial<FormLabels>;
  messages?: Partial<FormMessages>;
}

/**
 * A form config whose `onSubmit` knows its values from `fields`, and where a misspelled option or field
 * name is a type error. Put `fields` before `onSubmit`.
 */
export function defineForm<const F extends Fields>(
  config: Omit<FormConfig, "fields" | "initialValues" | "onSubmit"> & {
    fields: F & KnownOptions<F>;
    initialValues?: { [K in NoInfer<FieldNames<F>>]?: unknown };
    onSubmit: (values: ValuesOf<F>) => void | SubmitResultFor<FieldNames<F>> | Promise<void | SubmitResultFor<FieldNames<F>>>;
  },
): FormConfig {
  return config as unknown as FormConfig;
}

/** Whether a field takes several values: a checkbox with options. */
export function isCheckboxGroup(spec: FieldSpec): spec is CheckboxGroupField {
  return spec.type === "checkbox" && spec.options !== undefined;
}

export function isGroup(item: FieldSpec | FieldGroup): item is FieldGroup {
  return "legend" in item;
}

export function resolveLabels(config: FormConfig): FormLabels {
  return {
    submit: "Submit",
    submitting: "Submitting…",
    cancel: "Cancel",
    choose: "Choose…",
    errorPrefix: "Error:",
    required: "(required)",
    optional: "(optional)",
    summaryTitle: "There is a problem",
    ...config.labels,
  };
}

/**
 * A label as it reads mid-sentence: trailing punctuation dropped, and a leading capital lowered
 * unless the word is an acronym ("ID number" stays as is).
 */
export function inSentence(label: string): string {
  const plain = label.trim().replace(/[?:.!]+$/, "");
  return /^[A-Z][a-z]/.test(plain) ? plain.charAt(0).toLowerCase() + plain.slice(1) : plain;
}

export function resolveMessages(config: FormConfig): FormMessages {
  const plain = (label: string) => label.trim().replace(/[?:.!]+$/, "");
  // A question doesn't fit into a sentence: "Choose how do you claim."
  const answer = (label: string) => (label.trim().endsWith("?") ? `Answer “${label.trim()}”.` : undefined);
  return {
    required: (label) => answer(label) ?? `Enter ${inSentence(label)}.`,
    chooseRequired: (label) => answer(label) ?? `Choose ${inSentence(label)}.`,
    checkRequired: (label) => `Select “${plain(label)}” to continue.`,
    invalidEmail: "Enter an email address like name@example.com.",
    invalidUrl: "Enter a web address starting with https://.",
    badInput: (label) => `${plain(label)} must be a number.`,
    tooShort: (label, min) => `${plain(label)} must be at least ${min} characters.`,
    tooLong: (label, max) => `${plain(label)} must be ${max} characters or fewer.`,
    rangeUnderflow: (label, min) => `${plain(label)} must be ${min} or ${typeof min === "string" ? "later" : "more"}.`,
    rangeOverflow: (label, max) => `${plain(label)} must be ${max} or ${typeof max === "string" ? "earlier" : "less"}.`,
    stepMismatch: (label, step, min) => `${plain(label)} must go up in steps of ${step}${min ? `, starting from ${min}` : ""}.`,
    patternMismatch: (label) => `Enter ${inSentence(label)} in the right format.`,
    notAnOption: (label) => `Choose ${inSentence(label)} from the list.`,
    submitFailed: "Something went wrong. Please try again.",
    ...config.messages,
  };
}
