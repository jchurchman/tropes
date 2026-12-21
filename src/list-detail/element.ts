import type { ListDetailConfig } from "./config";
import { createListDetailController, type ListDetailController } from "./core";
import { htmlRenderer } from "./html-renderer";
import type { ListDetailRenderer } from "./renderer";
import { createRouter } from "./routing";

export interface SelectEventDetail {
  id: string | null;
}

/**
 * <trope-list-detail>: give it a config (and optionally a renderer) as properties.
 * Renders into light DOM, keeps the open item in the URL (see config.routing), and fires
 * "trope-list-detail:select" (bubbling, composed) whenever the open item changes.
 */
export class TropeListDetailElement extends HTMLElement {
  #config?: ListDetailConfig<any>;
  #renderer: ListDetailRenderer = htmlRenderer;
  #controller?: ListDetailController<any>;
  #items?: readonly any[];
  #error?: string;
  #cleanup: (() => void)[] = [];

  get config(): ListDetailConfig<any> | undefined {
    return this.#config;
  }
  set config(config: ListDetailConfig<any> | undefined) {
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

  get renderer(): ListDetailRenderer {
    return this.#renderer;
  }
  set renderer(renderer: ListDetailRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): ListDetailController<any> | undefined {
    return this.#controller;
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#teardown();
  }

  #teardown() {
    for (const fn of this.#cleanup.splice(0)) fn();
    this.#controller = undefined;
  }

  #remount() {
    this.#teardown();
    if (!this.isConnected || !this.#config) return;

    const controller = createListDetailController(this.#config);
    if (this.#error !== undefined) controller.setError(this.#error);
    if (this.#items) controller.setItems(this.#items);
    else void controller.load();
    const router = createRouter(this.#config);
    controller.select(router.read());

    let fromHistory = false;
    let previous = controller.getState().selectedId;
    this.#cleanup.push(
      controller.subscribe((state) => {
        if (state.selectedId === previous) return;
        previous = state.selectedId;
        if (!fromHistory) router.write(state.selectedId);
        this.dispatchEvent(
          new CustomEvent<SelectEventDetail>("trope-list-detail:select", {
            detail: { id: state.selectedId },
            bubbles: true,
            composed: true,
          }),
        );
      }),
      router.listen((id) => {
        fromHistory = true;
        controller.select(id);
        fromHistory = false;
      }),
      this.#renderer.mount(this, controller, router),
    );
    this.#controller = controller;
  }
}

export function defineListDetailElement(tagName = "trope-list-detail"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeListDetailElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-list-detail": TropeListDetailElement;
  }
}
