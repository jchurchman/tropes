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
  #cleanup: (() => void)[] = [];

  get config(): ListDetailConfig<any> | undefined {
    return this.#config;
  }
  set config(config: ListDetailConfig<any> | undefined) {
    this.#config = config;
    this.#remount();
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
    void controller.load();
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
