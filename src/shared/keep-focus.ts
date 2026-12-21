const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

/** What focus could be on in a row: the row itself if it's a link or button, then what's inside. */
function targets(row: HTMLElement): HTMLElement[] {
  return [...(row.matches(FOCUSABLE) ? [row] : []), ...row.querySelectorAll<HTMLElement>(FOCUSABLE)];
}

/**
 * Redraw a container without losing keyboard focus inside it. Focus goes to the same control of the
 * same row (matched by data-id), else of the row now in its place, else to `fallback`. A container
 * without rows counts as one row. Does nothing when focus is somewhere else.
 */
export function keepFocus(container: HTMLElement, redraw: () => void, fallback?: HTMLElement): void {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !container.contains(active)) return redraw();
  const rows = () => [...container.querySelectorAll<HTMLElement>("[data-id]")];
  const row = active.closest<HTMLElement>("[data-id]");
  const id = row?.dataset.id;
  const rowIndex = row ? rows().indexOf(row) : -1;
  const control = targets(row ?? container).indexOf(active);

  redraw();
  if (active.isConnected) return;

  const after = rows();
  const next = row ? (after.find((r) => r.dataset.id === id) ?? after[Math.min(rowIndex, after.length - 1)]) : container;
  const options = next ? targets(next) : [];
  const target = options[control] ?? options[0] ?? fallback;
  if (!target) return;
  if (target === fallback && !target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
}
