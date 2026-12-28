import { createBoardController, type BoardConfig, type BoardController } from "./core";
import { htmlRenderer, type BoardRenderer } from "./html-renderer";

/** <trope-board>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeBoardElement extends HTMLElement {
  #config?: BoardConfig<any, string>;
  #renderer: BoardRenderer = htmlRenderer;
  #controller?: BoardController<any>;
  #items?: readonly any[];
  #error?: string;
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
    if (this.#error !== undefined) board.setError(this.#error);
    if (this.#items) board.setItems(this.#items);
    else void board.load();
    this.#controller = board;
    this.#unmount = this.#renderer.mount(this, board);
  }
}

export function defineBoardElement(tagName = "trope-board"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeBoardElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-board": TropeBoardElement;
  }
}
