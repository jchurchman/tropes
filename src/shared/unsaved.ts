/** A value as a person sees it in an input: 5 and "5" are the same, as are all ways of being empty. */
function asShown(value: unknown): string {
  if (value === undefined || value === null || value === false) return "";
  if (Array.isArray(value)) return value.length ? JSON.stringify(value.map(String).sort()) : "";
  return String(value);
}

/** Whether two values of a form field would look the same. A checkbox group's order doesn't count. */
export function sameValue(a: unknown, b: unknown): boolean {
  return asShown(a) === asShown(b);
}

interface Watched {
  getState(): { unsaved: boolean };
  subscribe(listener: (state: { unsaved: boolean }) => void): () => void;
}

/** Tell the app each time `unsaved` flips. The returned function stops, saying false first if it was true. */
export function watchUnsaved(controller: Watched, onUnsaved: ((unsaved: boolean) => void) | undefined): () => void {
  let last = controller.getState().unsaved;
  const stop = controller.subscribe(({ unsaved }) => {
    if (unsaved === last) return;
    last = unsaved;
    onUnsaved?.(unsaved);
  });
  return () => {
    stop();
    if (last) onUnsaved?.(false);
  };
}
