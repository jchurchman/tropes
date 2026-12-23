export interface Option {
  value: string;
  label: string;
  /** Extra text shown after the label in a combobox list, e.g. a group or a shortcut. */
  hint?: string;
}

export function normalizeOptions(options: readonly (Option | string)[]): Option[] {
  return options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
}

/** The label to show for a stored value: its option's, or the value itself when it isn't listed. */
export function optionLabel(options: readonly Option[] | undefined, value: unknown): string {
  const stored = String(value);
  return options?.find((o) => o.value === stored)?.label ?? stored;
}

/** The options, then any of `values` they don't list, shown as themselves. */
export function withUnlisted(options: readonly Option[], values: readonly string[]): Option[] {
  const listed = new Set(options.map((o) => o.value));
  return [...options, ...normalizeOptions(values.filter((v) => !listed.has(v)))];
}
