import type { StandardSchemaV1 } from "../schema/standard-schema";
import type { Option } from "../shared/options";
import type { Fields, ValuesOf } from "./values";

export { normalizeOptions, type Option } from "../shared/options";

export type Values = Record<string, unknown>;

export type FieldKind =
  | "text"
  | "email"
  | "url"
  | "tel"
  | "password"
  | "number"
  | "date"
  | "textarea"
  | "select"
  | "combobox"
  | "radio"
  | "checkbox"
  | "checkboxes";

interface FieldBase {
  /** Key in the submitted values. Must be unique, and safe in an HTML id. */
  name: string;
  label: string;
  /** Help text under the label, read out with the field. */
  hint?: string;
  required?: boolean;
  /** Explains the field to agents. Defaults to the hint. */
  description?: string;
  /** Show the field only when this returns true. Hidden fields aren't validated or submitted. */
  showWhen?: (values: Values) => boolean;
  /** Extra check after the built-in ones. Return an error message, or nothing. */
  validate?: (value: unknown, values: Values) => string | undefined;
}

export interface TextField extends FieldBase {
  kind: "text" | "email" | "url" | "tel" | "password" | "textarea";
  /** An HTML autocomplete token, e.g. "given-name", "street-address", "new-password". */
  autocomplete?: string;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  /** Shown when `pattern` doesn't match. */
  patternMessage?: string;
  /** Visible rows, for textarea. */
  rows?: number;
}

export interface NumberField extends FieldBase {
  kind: "number";
  min?: number;
  max?: number;
  step?: number;
  autocomplete?: string;
}

export interface DateField extends FieldBase {
  kind: "date";
  /** ISO dates, YYYY-MM-DD. */
  min?: string;
  max?: string;
  autocomplete?: string;
}

export interface ChoiceField extends FieldBase {
  kind: "select" | "radio" | "checkboxes";
  options: (Option | string)[];
}

export interface ComboboxField extends FieldBase {
  kind: "combobox";
  /** A fixed list, or a function that finds options for what's been typed. */
  options: (Option | string)[] | ((query: string) => Option[] | Promise<Option[]>);
  /**
   * The label for a stored value, when `options` looks them up: the form can't know that "7" means
   * "Ana" until a search has returned it. Asked for the value the form opened with, and by agent
   * tools to check a value. Undefined means there's no such option.
   */
  labelFor?: (value: string) => string | undefined | Promise<string | undefined>;
  /** Accept text that isn't one of the options. Default false: the value must be an option. */
  allowCustom?: boolean;
  autocomplete?: string;
}

export interface CheckboxField extends FieldBase {
  kind: "checkbox";
}

export type FieldSpec = TextField | NumberField | DateField | ChoiceField | ComboboxField | CheckboxField;

/** Fields grouped under a heading, drawn as a <fieldset> with a <legend>. */
export interface FieldGroup {
  group: string;
  hint?: string;
  fields: FieldSpec[];
  showWhen?: (values: Values) => boolean;
}

export interface SubmitResult {
  /** Shown in the error summary at the top. */
  error?: string;
  fieldErrors?: Record<string, string>;
}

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
  noResults: string;
  results: (n: number) => string;
}

export interface FormMessages {
  required: (label: string) => string;
  chooseRequired: (label: string) => string;
  /** A required single checkbox, such as agreeing to terms. */
  checkRequired: (label: string) => string;
  invalidEmail: string;
  invalidUrl: string;
  invalidNumber: (label: string) => string;
  tooShort: (label: string, min: number) => string;
  tooLong: (label: string, max: number) => string;
  tooSmall: (label: string, min: number | string) => string;
  tooLarge: (label: string, max: number | string) => string;
  pattern: (label: string) => string;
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

/** A form config whose `onSubmit` knows its values from `fields`. Put `fields` before `onSubmit`. */
export function defineForm<const F extends Fields>(
  config: Omit<FormConfig, "fields" | "onSubmit"> & {
    fields: F;
    onSubmit: (values: ValuesOf<F>) => ReturnType<FormConfig["onSubmit"]>;
  },
): FormConfig {
  return config as unknown as FormConfig;
}

export function isGroup(item: FieldSpec | FieldGroup): item is FieldGroup {
  return "group" in item;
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
    noResults: "No matches",
    results: (n) => `${n} ${n === 1 ? "result" : "results"} available`,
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
  return {
    required: (label) => `Enter ${inSentence(label)}.`,
    chooseRequired: (label) => `Choose ${inSentence(label)}.`,
    checkRequired: (label) => `Select “${plain(label)}” to continue.`,
    invalidEmail: "Enter an email address like name@example.com.",
    invalidUrl: "Enter a web address starting with https://.",
    invalidNumber: (label) => `${plain(label)} must be a number.`,
    tooShort: (label, min) => `${plain(label)} must be at least ${min} characters.`,
    tooLong: (label, max) => `${plain(label)} must be ${max} characters or fewer.`,
    tooSmall: (label, min) => `${plain(label)} must be ${min} or more.`,
    tooLarge: (label, max) => `${plain(label)} must be ${max} or less.`,
    pattern: (label) => `Enter ${inSentence(label)} in the right format.`,
    notAnOption: (label) => `Choose ${inSentence(label)} from the list.`,
    submitFailed: "Something went wrong. Please try again.",
    ...config.messages,
  };
}
