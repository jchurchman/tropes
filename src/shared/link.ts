import { el } from "./dom";

/**
 * An `<a href>` that hands plain left-clicks to the app's router. Modified clicks, downloads, and links
 * to other sites or tabs stay the browser's, and without `onNavigate` it's an ordinary link.
 */
export function routedLink(
  props: Partial<HTMLAnchorElement> & { href: string },
  onNavigate: ((href: string) => void) | undefined,
  ...children: (Node | string)[]
): HTMLAnchorElement {
  const link = el("a", props, ...children);
  if (onNavigate) {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || !isPlainClick(event) || link.origin !== location.origin) return;
      if (link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      event.preventDefault();
      onNavigate(link.getAttribute("href")!);
    });
  }
  return link;
}

/** A left click without modifier keys: anything else should keep the browser's link behavior. */
function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
