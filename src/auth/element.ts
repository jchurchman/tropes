import type { AuthConfig } from "./config";
import { createAuthController, type AuthController, type AuthState } from "./core";
import { htmlRenderer } from "./html-renderer";
import type { AuthRenderer } from "./renderer";

export interface AuthEventDetail {
  state: AuthState;
}

/**
 * <trope-auth>: give it a config (and optionally a renderer) as properties.
 * Renders into light DOM. Fires "trope-auth:success" and "trope-auth:error" (bubbling,
 * composed) after each submit attempt.
 */
export class TropeAuthElement extends HTMLElement {
  #config?: AuthConfig;
  #renderer: AuthRenderer = htmlRenderer;
  #controller?: AuthController;
  #unmount?: () => void;

  get config(): AuthConfig | undefined {
    return this.#config;
  }
  set config(config: AuthConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): AuthRenderer {
    return this.#renderer;
  }
  set renderer(renderer: AuthRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): AuthController | undefined {
    return this.#controller;
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#teardown();
  }

  #teardown() {
    this.#unmount?.();
    this.#unmount = undefined;
    this.#controller = undefined;
  }

  #remount() {
    this.#teardown();
    if (!this.isConnected || !this.#config) return;

    const controller = createAuthController(this.#config);
    let previous = controller.getState().status;
    controller.subscribe((state) => {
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
    this.#controller = controller;
    this.#unmount = this.#renderer.mount(this, controller);
  }
}

export function defineAuthElement(tagName = "trope-auth"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeAuthElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-auth": TropeAuthElement;
  }
}
