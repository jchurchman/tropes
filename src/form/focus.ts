type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** Which of a field's controls to focus: the chosen radio or checkbox, else the first that can be. */
export function controlToFocus(controls: Iterable<Control>): Control | undefined {
  const usable = [...controls].filter((control) => !control.disabled);
  return usable.find((control) => "checked" in control && control.checked) ?? usable[0];
}

/** Focus a field in `host` by name, or the first field on show. Returns whether there was one. */
export function focusField(host: ParentNode, name?: string): boolean {
  const controls = [...host.querySelectorAll<Control>("input, textarea, select")];
  const shown = controls.filter((control) => !control.closest("[hidden], fieldset:disabled"));
  const wanted = name ?? shown.find((control) => !control.disabled)?.name;
  const target = controlToFocus(shown.filter((control) => control.name === wanted));
  target?.focus();
  return target !== undefined;
}
