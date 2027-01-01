import type { FormConfig } from "./config";
import { createFormController, type FormController, type FormState } from "./core";
import { htmlRenderer, type FormRenderer } from "./html-renderer";
import { warnBeforeReset, watchUnsaved } from "../shared/unsaved";
import { BaseElement, isMoving, registerElement } from "../shared/element";
import { takeOver } from "../shared/server-markup";

export interface FormEventDetail {
  state: FormState;
  /** The values onSubmit received (on success) or would have received. */
  values: Record<string, unknown>;
}

/**
 * <trope-form>: give it a config (and optionally a renderer) as properties. Light DOM. Fires
 * "trope-form:success" and "trope-form:error" (bubbling, composed) after each submit attempt.
 */
export class TropeFormElement extends BaseElement {
  #config?: FormConfig;
  #renderer: FormRenderer = htmlRenderer;
  #controller?: FormController;
  #unmount?: () => void;

  get config(): FormConfig | undefined {
    return this.#config;
  }
  set config(config: FormConfig | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.unsaved, config);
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

  /** Whether leaving now would lose changes. False while a submit is being saved, and after it. */
  get unsaved(): boolean {
    return this.#controller?.getState().unsaved ?? false;
  }

  connectedCallback() {
    if (!isMoving()) this.#remount();
  }

  disconnectedCallback() {
    if (isMoving()) return;
    this.#teardown();
  }

  #teardown() {
    const unmount = this.#unmount;
    this.#unmount = undefined;
    this.#controller = undefined;
    unmount?.();
  }

  #remount() {
    this.#teardown();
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
    const finish = takeOver(this);
    const unmount = this.#renderer.mount(this, controller);
    const unwatch = watchUnsaved(controller, this.#config.onUnsaved);
    this.#controller = controller;
    this.#unmount = () => {
      stop();
      unwatch();
      unmount();
    };
    finish();
  }
}

export function defineFormElement(tagName = "trope-form"): void {
  registerElement(tagName, TropeFormElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-form": TropeFormElement;
  }
}
