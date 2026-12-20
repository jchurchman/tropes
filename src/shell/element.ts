import type { ShellConfig } from "./config";
import { htmlRenderer, type ShellRenderer } from "./html-renderer";

/**
 * <trope-shell>: wraps the page content you put inside it in <main> and draws the header,
 * optional sidebar and footer around it from `config`. Light DOM. Re-marks the current page on
 * back/forward; call refresh() after client-side navigation that uses pushState.
 */
export class TropeShellElement extends HTMLElement {
  #config?: ShellConfig;
  #renderer: ShellRenderer = htmlRenderer;
  #mounted?: { refresh(): void; unmount(): void };
  #onPopState = () => this.refresh();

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

  refresh() {
    this.#mounted?.refresh();
  }

  connectedCallback() {
    addEventListener("popstate", this.#onPopState);
    this.#remount();
  }

  disconnectedCallback() {
    removeEventListener("popstate", this.#onPopState);
    this.#unmount();
  }

  #unmount() {
    this.#mounted?.unmount();
    this.#mounted = undefined;
  }

  #remount() {
    this.#unmount();
    if (!this.isConnected || !this.#config) return;
    this.#mounted = this.#renderer.mount(this, this.#config, [...this.childNodes]);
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
