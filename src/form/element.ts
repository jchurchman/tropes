import type { FormConfig } from "./config";
import { createFormController, type FormController, type FormState } from "./core";
import { htmlRenderer, type FormRenderer } from "./html-renderer";

export interface FormEventDetail {
  state: FormState;
  /** The values onSubmit received (on success) or would have received. */
  values: Record<string, unknown>;
}

/**
 * <trope-form>: give it a config (and optionally a renderer) as properties. Light DOM. Fires
 * "trope-form:success" and "trope-form:error" (bubbling, composed) after each submit attempt.
 */
export class TropeFormElement extends HTMLElement {
  #config?: FormConfig;
  #renderer: FormRenderer = htmlRenderer;
  #controller?: FormController;
  #unmount?: () => void;

  get config(): FormConfig | undefined {
    return this.#config;
  }
  set config(config: FormConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): FormRenderer {
    return this.#renderer;
  }
  set renderer(renderer: FormRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): FormController | undefined {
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

    const controller = createFormController(this.#config);
    let previous = controller.getState().status;
    const stop = controller.subscribe((state) => {
      if (state.status === previous) return;
      previous = state.status;
      if (state.status === "success" || state.status === "error") {
        this.dispatchEvent(
          new CustomEvent<FormEventDetail>(`trope-form:${state.status}`, {
            detail: { state, values: controller.output() },
            bubbles: true,
            composed: true,
          }),
        );
      }
    });
    const unmount = this.#renderer.mount(this, controller);
    this.#controller = controller;
    this.#unmount = () => {
      stop();
      unmount();
    };
  }
}

export function defineFormElement(tagName = "trope-form"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeFormElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-form": TropeFormElement;
  }
}
