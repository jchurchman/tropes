import { createBoardController, type BoardConfig, type BoardController } from "./core";
import { htmlRenderer, type BoardRenderer } from "./html-renderer";

/** <trope-board>: give it a config (and optionally a renderer) as properties. Light DOM. */
export class TropeBoardElement extends HTMLElement {
  #config?: BoardConfig<any>;
  #renderer: BoardRenderer = htmlRenderer;
  #controller?: BoardController<any>;
  #unmount?: () => void;

  get config(): BoardConfig<any> | undefined {
    return this.#config;
  }
  set config(config: BoardConfig<any> | undefined) {
    this.#config = config;
    this.#remount();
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
    this.#controller = board;
    this.#unmount = this.#renderer.mount(this, board);
    void board.load();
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
