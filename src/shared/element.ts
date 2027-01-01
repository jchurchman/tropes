/** `HTMLElement`, or an empty stand-in where there's no browser, so a server can import a module that has an element. */
export const BaseElement: typeof HTMLElement = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

/**
 * Register an element, unless the name is taken. Does nothing without a browser. It registers a
 * subclass, because a class can only have one name and the app may want the element under two.
 */
export function registerElement(tagName: string, element: typeof HTMLElement): void {
  if (!globalThis.customElements || customElements.get(tagName)) return;
  customElements.define(tagName, class extends element {});
}

let moving = false;

/**
 * Move elements around the page without the tropes among them noticing. To an element, a move looks
 * like being removed and added again, and it would start over: a form would lose its answers.
 */
export function keepDrawn(move: () => void): void {
  const before = moving;
  moving = true;
  try {
    move();
  } finally {
    moving = before;
  }
}

/** Whether an element is being connected or disconnected only because it's being moved. */
export const isMoving = () => moving;
