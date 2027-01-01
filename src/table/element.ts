import type { TableConfig } from "./config";
import { createTableController, type TableController } from "./core";
import { htmlRenderer, type TableRenderer } from "./html-renderer";
import type { TableQuery } from "../shared/held-query";
import { BaseElement, isMoving, registerElement } from "../shared/element";
import { serverMarkup, takeOver } from "../shared/server-markup";
import { startItems } from "../shared/start";

/** <trope-table>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeTableElement extends BaseElement {
  #config?: TableConfig<any, string>;
  #renderer: TableRenderer = htmlRenderer;
  #controller?: TableController<any>;
  #items?: readonly any[];
  #error?: string;
  #query?: TableQuery;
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
    if (!this.#controller) this.#remount();
  }

  /**
   * The search, filters, sort and page to show. With `onQuery` in the config your app holds them: set this each time
   * onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
   * nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.
   */
  get query(): TableQuery | undefined {
    return this.#query;
  }
  set query(query: TableQuery | undefined) {
    this.#query = query;
    this.#controller?.setQuery(query);
  }

  /** A message to show when loading failed. Any items already on screen stay. Undefined clears it. */
  get error(): string | undefined {
    return this.#error;
  }
  set error(message: string | undefined) {
    if (message === this.#error) return;
    this.#error = message;
    if (this.#controller) this.#controller.setError(message);
    else this.#remount();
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
    if (!isMoving()) this.#remount();
  }

  disconnectedCallback() {
    if (isMoving()) return;
    this.#unmount?.();
    this.#unmount = undefined;
  }

  #remount() {
    this.#unmount?.();
    this.#unmount = undefined;
    this.#controller = undefined;
    if (!this.isConnected || !this.#config) return;
    // Rather than replace a server's drawing with "Loading…", leave it until there's something to show.
    if (this.#items === undefined && this.#error === undefined && !this.#config.items && serverMarkup(this).length) return;
    const controller = createTableController(this.#config);
    startItems(controller, this.#config, { items: this.#items, query: this.#query, error: this.#error });
    this.#controller = controller;
    const finish = takeOver(this);
    this.#unmount = this.#renderer.mount(this, controller);
    finish();
  }
}

export function defineTableElement(tagName = "trope-table"): void {
  registerElement(tagName, TropeTableElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-table": TropeTableElement;
  }
}
