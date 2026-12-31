import { createBoardController, type BoardConfig, type BoardController } from "./core";
import { htmlRenderer, type BoardRenderer } from "./html-renderer";
import type { Query } from "../shared/query";
import { BaseElement, registerElement } from "../shared/element";

/** <trope-board>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeBoardElement extends BaseElement {
  #config?: BoardConfig<any, string>;
  #renderer: BoardRenderer = htmlRenderer;
  #controller?: BoardController<any>;
  #items?: readonly any[];
  #error?: string;
  #query?: Query;
  #unmount?: () => void;

  get config(): BoardConfig<any, string> | undefined {
    return this.#config;
  }
  set config(config: BoardConfig<any, string> | undefined) {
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

  /**
   * The search and filters to show. With `onQuery` in the config your app holds them: set this each time
   * onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
   * nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.
   */
  get query(): Query | undefined {
    return this.#query;
  }
  set query(query: Query | undefined) {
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
    this.#controller?.setError(message);
  }

  get renderer(): BoardRenderer {
    return this.#renderer;
  }
  set renderer(renderer: BoardRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): BoardController<any> | undefined {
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
    const board = createBoardController(this.#config);
    board.setQuery(this.#query);
    if (this.#error !== undefined) board.setError(this.#error);
    if (this.#items) board.setItems(this.#items);
    else void board.load();
    this.#controller = board;
    this.#unmount = this.#renderer.mount(this, board);
  }
}

export function defineBoardElement(tagName = "trope-board"): void {
  registerElement(tagName, TropeBoardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-board": TropeBoardElement;
  }
}
