import type { ShellConfig } from "./config";
import { htmlRenderer, type ShellRenderer } from "./html-renderer";

const isAction = (node: Node) => node instanceof Element && node.getAttribute("slot") === "actions";

/**
 * <trope-shell>: wraps the page content you put inside it in <main> and draws the header,
 * optional sidebar and footer around it from `config`. Direct children with slot="actions" go in the
 * header instead. Light DOM. Set `current` whenever your app
 * navigates; it never watches the URL itself.
 */
export class TropeShellElement extends HTMLElement {
  #config?: ShellConfig;
  #renderer: ShellRenderer = htmlRenderer;
  #mounted?: { setCurrent(current: string): void; unmount(): void };
  #current?: string;

  get config(): ShellConfig | undefined {
    return this.#config;
  }
  set config(config: ShellConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): ShellRenderer {
    return this.#renderer;
  }
  set renderer(renderer: ShellRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  /**
   * The current page's URL, which links are marked against. Until you set it, the address when the
   * shell was drawn. Set it whenever your app navigates without loading a new page.
   */
  get current(): string | undefined {
    return this.#current;
  }
  set current(current: string | undefined) {
    this.#current = current;
    this.#mounted?.setCurrent(current ?? location.href);
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#unmount();
  }

  #unmount() {
    this.#mounted?.unmount();
    this.#mounted = undefined;
  }

  #remount() {
    this.#unmount();
    if (!this.isConnected || !this.#config) return;
    const nodes = [...this.childNodes];
    const content = nodes.filter((node) => !isAction(node));
    this.#mounted = this.#renderer.mount(this, this.#config, content, this.#current ?? location.href, nodes.filter(isAction));
  }
}

export function defineShellElement(tagName = "trope-shell"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeShellElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-shell": TropeShellElement;
  }
}
