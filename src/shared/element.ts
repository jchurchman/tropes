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
