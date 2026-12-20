import type { TableConfig } from "./config";
import { createTableController, type TableController } from "./core";
import { htmlRenderer, type TableRenderer } from "./html-renderer";

/** <trope-table>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeTableElement extends HTMLElement {
  #config?: TableConfig<any>;
  #renderer: TableRenderer = htmlRenderer;
  #controller?: TableController<any>;
  #unmount?: () => void;

  get config(): TableConfig<any> | undefined {
    return this.#config;
  }
  set config(config: TableConfig<any> | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): TableRenderer {
    return this.#renderer;
  }
  set renderer(renderer: TableRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): TableController<any> | undefined {
    return this.#controller;
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#unmount?.();
    this.#unmount = undefined;
  }

  #remount() {
    this.#unmount?.();
    this.#unmount = undefined;
    this.#controller = undefined;
    if (!this.isConnected || !this.#config) return;
    const controller = createTableController(this.#config);
    this.#controller = controller;
    this.#unmount = this.#renderer.mount(this, controller);
    void controller.load();
  }
}

export function defineTableElement(tagName = "trope-table"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeTableElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-table": TropeTableElement;
  }
}
