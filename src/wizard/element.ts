import { createWizardController, type WizardConfig, type WizardController, type WizardState } from "./core";
import { warnBeforeReset, watchUnsaved } from "../shared/unsaved";
import { htmlRenderer, type WizardRenderer } from "./html-renderer";
import { BaseElement, isMoving, registerElement } from "../shared/element";
import { takeOver } from "../shared/server-markup";

export interface WizardEventDetail {
  state: WizardState;
}

/**
 * <trope-wizard>: give it a config as a property. Light DOM. Fires "trope-wizard:step" when
 * another step (or the review) opens, and "trope-wizard:success" / "trope-wizard:error" after the
 * final submit. All bubble and are composed.
 */
export class TropeWizardElement extends BaseElement {
  #config?: WizardConfig;
  #renderer: WizardRenderer = htmlRenderer;
  #controller?: WizardController;
  #unmount?: () => void;

  get config(): WizardConfig | undefined {
    return this.#config;
  }
  set config(config: WizardConfig | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.unsaved, config);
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

  /** Whether leaving now would lose answers. False while the wizard is being submitted, and after it. */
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
    const wizard = createWizardController(this.#config);
    const fire = (type: string, state: WizardState) =>
      this.dispatchEvent(new CustomEvent<WizardEventDetail>(`trope-wizard:${type}`, { detail: { state }, bubbles: true, composed: true }));
    let { at, status } = wizard.getState();
    const stop = wizard.subscribe((state) => {
      if (state.at !== at) fire("step", state);
      if (state.status !== status && (state.status === "success" || state.status === "error")) fire(state.status, state);
      ({ at, status } = state);
    });
    const finish = takeOver(this);
    const unmount = this.#renderer.mount(this, wizard);
    const unwatch = watchUnsaved(wizard, this.#config.onUnsaved);
    this.#controller = wizard;
    this.#unmount = () => {
      stop();
      unwatch();
      unmount();
    };
    finish();
  }
}

export function defineWizardElement(tagName = "trope-wizard"): void {
  registerElement(tagName, TropeWizardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-wizard": TropeWizardElement;
  }
}
