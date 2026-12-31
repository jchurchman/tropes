import {
  isGroup,
  type CheckboxField,
  type CheckboxGroupField,
  type ChoiceField,
  type DateField,
  type FieldGroup,
  type FieldSpec,
  type FieldType,
  type NumberField,
  type PasswordField,
  type TextareaField,
  type TextField,
  type Values,
} from "./config";

type Keys<T> = Record<keyof T, true>;

const BASE = {
  type: true, name: true, label: true, hint: true, required: true, requiredMessage: true, disabled: true, description: true, showWhen: true, validate: true,
} as const;
const TEXT = { autocomplete: true, placeholder: true, readOnly: true, minLength: true, maxLength: true, inputMode: true, spellcheck: true, autocapitalize: true } as const;

// `Keys` makes these keep up with the types: a missing or extra option doesn't compile.
const password: Keys<PasswordField> = { ...BASE, ...TEXT, pattern: true, patternMessage: true };
const text: Keys<TextField> = { ...password, list: true };
const textarea: Keys<TextareaField> = { ...BASE, ...TEXT, rows: true };
const number: Keys<NumberField> = { ...BASE, autocomplete: true, placeholder: true, readOnly: true, inputMode: true, min: true, max: true, step: true };
const date: Keys<DateField> = { ...BASE, autocomplete: true, readOnly: true, min: true, max: true };
const choice: Keys<ChoiceField> = { ...BASE, autocomplete: true, options: true };
const checkbox: Keys<CheckboxField> & Keys<CheckboxGroupField> = { ...BASE, options: true };
const group: Keys<FieldGroup> = { legend: true, hint: true, fields: true, showWhen: true };

const OPTIONS: Record<FieldType, Record<string, true>> = {
  text, email: text, url: text, tel: text, password, textarea, number,
  date, time: date, "datetime-local": date, select: choice, radio: choice, checkbox,
};

/** Throws for a field with no known type, or an option its type doesn't have: usually a typo. */
export function checkOptions(item: FieldSpec | FieldGroup): void {
  const known = isGroup(item) ? group : Object.hasOwn(OPTIONS, item.type) ? OPTIONS[item.type] : undefined;
  const what = isGroup(item) ? `group "${item.legend}"` : `field "${item.name}"`;
  if (!known) throw new Error(`tropes/form: ${what} has no known type`);
  const unknown = Object.keys(item).find((key) => !Object.hasOwn(known, key));
  if (unknown) throw new Error(`tropes/form: ${what} has an unknown option "${unknown}"${isGroup(item) ? "" : ` for type "${item.type}"`}`);
}

/**
 * Hands callbacks their values, noticing when one reads a name that isn't a field: `v.categry === "x"`
 * would otherwise hide a field for good, without a word. That throws until `ready` is called, so a typo
 * is found at setup. A read that only happens later, behind a condition, is logged once instead: by then
 * someone is filling in the form.
 */
export function createReader(module: string, names: ReadonlySet<string>) {
  let settingUp = true;
  const logged = new Set<string>();
  function unknown(name: string) {
    const message = `tropes/${module}: a callback reads values.${name}, which isn't one of the fields`;
    if (settingUp) throw new Error(message);
    if (!logged.has(name)) console.error(message);
    logged.add(name);
  }
  return {
    values: (values: Values): Values =>
      new Proxy(values, {
        get(target, key, receiver) {
          if (typeof key === "string" && !names.has(key) && !(key in target)) unknown(key);
          return Reflect.get(target, key, receiver);
        },
      }),
    ready() {
      settingUp = false;
    },
  };
}
