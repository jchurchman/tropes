/** Marks what a server drew: each element directly inside the trope. */
export const SERVER = "data-trope-server";
/** Mark where a shell's server markup holds the page's own children. */
export const MAIN = "data-trope-main";
export const ACTIONS = "data-trope-actions";

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** What a server drew inside an element, until the element draws for itself. */
export const serverMarkup = (host: HTMLElement): HTMLElement[] =>
  [...host.children].filter((child): child is HTMLElement => child.hasAttribute(SERVER));

const isToggle = (control: Control): control is HTMLInputElement => control.type === "checkbox" || control.type === "radio";

function isChanged(control: Control): boolean {
  if (control instanceof HTMLSelectElement) {
    const first = [...control.options].find((option) => option.defaultSelected) ?? control.options[0];
    return control.value !== (first?.value ?? "");
  }
  return isToggle(control) ? control.checked !== control.defaultChecked : control.value !== control.defaultValue;
}

/** Put in what someone typed or chose, and say so as the browser would. */
function fill(control: Control, from: Control) {
  if (isToggle(control)) {
    const { checked } = from as HTMLInputElement;
    // A radio that lost its choice needs nothing: the one that got it says so.
    if (control.checked === checked || (control.type === "radio" && !checked)) return;
    control.checked = checked;
  } else {
    if (control.value === from.value) return;
    control.value = from.value;
  }
  control.dispatchEvent(new Event("input", { bubbles: true }));
  control.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Before an element draws over its server markup, note what someone has done there already: typed,
 * chosen, opened, scrolled or focused. Returns a function that removes the markup and does the same in
 * the new drawing, matching elements by their place. `kept` are nodes that move into it as they are.
 */
export function takeOver(host: HTMLElement, kept: readonly Node[] = []): () => void {
  const roots = serverMarkup(host);
  if (!roots.length) return () => {};

  const isKept = (node: Node) => kept.some((k) => k.contains(node));
  const pathOf = (node: Element): number[] => {
    const path: number[] = [];
    for (let at = node; at.parentElement; at = at.parentElement) {
      const root = roots.indexOf(at as HTMLElement);
      if (root >= 0) return [root, ...path];
      path.unshift([...at.parentElement.children].indexOf(at));
    }
    return path;
  };
  const steps: (() => void)[] = [];
  /** Do something with an element's counterpart, if the new drawing has the same one in that place. */
  const carry = <T extends Element>(old: T, then: (now: T) => void) => {
    if (isKept(old)) return void steps.push(() => then(old));
    const path = pathOf(old);
    steps.push(() => {
      let now: Element | undefined = host;
      for (const index of path) now = now?.children[index];
      // Links within the page point at ids, which a server numbers differently.
      const nameOf = (node: Element) => ["name", "type", "href"].map((name) => node.getAttribute(name)?.replace(/^#.*/, "#")).join();
      const same = now && nameOf(now) === nameOf(old);
      if (same && now!.tagName === old.tagName) then(now as T);
    });
  };

  for (const old of roots.flatMap((root) => [root, ...root.querySelectorAll<HTMLElement>("*")])) {
    const { scrollTop, scrollLeft } = old;
    if (scrollTop || scrollLeft) carry(old, (now) => void Object.assign(now, { scrollTop, scrollLeft }));
    if (isKept(old)) continue;
    if (old instanceof HTMLDetailsElement) carry(old, (now) => void (now.open = old.open));
    if (old.matches("input, select, textarea") && isChanged(old as unknown as Control)) {
      carry(old as unknown as Control, (now) => fill(now, old as unknown as Control));
    }
  }

  const active = document.activeElement as HTMLElement | null;
  if (active && roots.some((root) => root.contains(active))) {
    const { selectionStart, selectionEnd } = active as Partial<HTMLInputElement>;
    carry(active, (now) => {
      now.focus({ preventScroll: true });
      if (typeof selectionStart === "number") (now as HTMLInputElement).setSelectionRange(selectionStart, selectionEnd!);
    });
  }

  return () => {
    for (const root of roots) root.remove();
    for (const step of steps) step();
  };
}
