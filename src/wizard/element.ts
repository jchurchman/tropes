import { createWizardController, type WizardConfig, type WizardController, type WizardState } from "./core";
import { htmlRenderer, type WizardRenderer } from "./html-renderer";

export interface WizardEventDetail {
  state: WizardState;
}

/**
 * <trope-wizard>: give it a config as a property. Light DOM. Fires "trope-wizard:step" when
 * another step (or the review) opens, and "trope-wizard:success" / "trope-wizard:error" after the
 * final submit. All bubble and are composed.
 */
export class TropeWizardElement extends HTMLElement {
  #config?: WizardConfig;
  #renderer: WizardRenderer = htmlRenderer;
  #controller?: WizardController;
  #unmount?: () => void;

  get config(): WizardConfig | undefined {
    return this.#config;
  }
  set config(config: WizardConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): WizardRenderer {
    return this.#renderer;
  }
  set renderer(renderer: WizardRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): WizardController | undefined {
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
    const wizard = createWizardController(this.#config);
    const fire = (type: string, state: WizardState) =>
      this.dispatchEvent(new CustomEvent<WizardEventDetail>(`trope-wizard:${type}`, { detail: { state }, bubbles: true, composed: true }));
    let { at, status } = wizard.getState();
    const stop = wizard.subscribe((state) => {
      if (state.at !== at) fire("step", state);
      if (state.status !== status && (state.status === "success" || state.status === "error")) fire(state.status, state);
      ({ at, status } = state);
    });
    const unmount = this.#renderer.mount(this, wizard);
    this.#controller = wizard;
    this.#unmount = () => {
      stop();
      unmount();
    };
  }
}

export function defineWizardElement(tagName = "trope-wizard"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeWizardElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-wizard": TropeWizardElement;
  }
}
