export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/**
 * Text for screen readers only. The wrapper is positioned so the absolutely positioned text belongs
 * to it: otherwise the text escapes any scroll container around it and widens the page.
 */
export function hiddenText(text: string): HTMLElement {
  const inner = el("span", {}, text);
  inner.style.cssText =
    "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";
  const wrapper = el("span", {}, inner);
  wrapper.style.position = "relative";
  return wrapper;
}
