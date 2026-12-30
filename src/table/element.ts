import type { TableConfig } from "./config";
import { createTableController, type TableController } from "./core";
import { htmlRenderer, type TableRenderer } from "./html-renderer";

/** <trope-table>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeTableElement extends HTMLElement {
  #config?: TableConfig<any, string>;
  #renderer: TableRenderer = htmlRenderer;
  #controller?: TableController<any>;
  #items?: readonly any[];
  #error?: string;
  #unmount?: () => void;

  get config(): TableConfig<any, string> | undefined {
    return this.#config;
  }
  set config(config: TableConfig<any, string> | undefined) {
    this.#config = config;
    this.#remount();
  }

  /**
   * The app's data. Set a new array whenever it changes: the element redraws and keeps what the
   * person was doing (setting the same array again does nothing). Undefined means it's still
   * loading, unless the config has `items` of its own. tropes never changes the array.
   */
  get items(): readonly any[] | undefined {
    return this.#items;
  }
  set items(items: readonly any[] | undefined) {
    if (items === this.#items) return;
    this.#controller?.setItems(items);
    this.#items = items;
  }

  /** A message to show when loading failed. Any items already on screen stay. Undefined clears it. */
  get error(): string | undefined {
    return this.#error;
  }
  set error(message: string | undefined) {
    if (message === this.#error) return;
    this.#error = message;
    this.#controller?.setError(message);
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
    if (this.#error !== undefined) controller.setError(this.#error);
    if (this.#items) controller.setItems(this.#items);
    else void controller.load();
    this.#controller = controller;
    this.#unmount = this.#renderer.mount(this, controller);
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
