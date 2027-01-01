import { createFormController, type FormController, type FormState } from "../form/core";
import { htmlRenderer, type FormRenderer } from "../form/html-renderer";
import type { AuthConfig } from "./config";
import { authForm } from "./form";
import { mountAuth } from "./view";
import { warnBeforeReset } from "../shared/unsaved";
import { BaseElement, isMoving, registerElement } from "../shared/element";
import { takeOver } from "../shared/server-markup";

export interface AuthEventDetail {
  state: FormState;
}

/**
 * <trope-auth>: give it a config as a property. Draws, in light DOM: third-party sign-in buttons
 * (sign-in and sign-up, when `providers` is set), the form (by the form trope, so it shares its
 * validation, error summary and accessibility), and the links that fit the mode. Fires
 * "trope-auth:success" and "trope-auth:error" (bubbling, composed) after each submit attempt.
 * `renderer` swaps how the form part is drawn.
 */
export class TropeAuthElement extends BaseElement {
  #config?: AuthConfig;
  #renderer: FormRenderer = htmlRenderer;
  #controller?: FormController;
  #unmount?: () => void;

  get config(): AuthConfig | undefined {
    return this.#config;
  }
  set config(config: AuthConfig | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.#controller?.getState().unsaved ?? false, config);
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

    const config = this.#config;
    const controller = createFormController(authForm(config));
    let previous = controller.getState().status;
    const stop = controller.subscribe((state) => {
      if (state.status === previous) return;
      previous = state.status;
      if (state.status === "success" || state.status === "error") {
        this.dispatchEvent(
          new CustomEvent<AuthEventDetail>(`trope-auth:${state.status}`, {
            detail: { state },
            bubbles: true,
            composed: true,
          }),
        );
      }
    });
    const finish = takeOver(this);
    const unmount = mountAuth(this, config, controller, this.#renderer);
    this.#controller = controller;
    this.#unmount = () => {
      stop();
      unmount();
    };
    finish();
  }
}

export function defineAuthElement(tagName = "trope-auth"): void {
  registerElement(tagName, TropeAuthElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-auth": TropeAuthElement;
  }
}
