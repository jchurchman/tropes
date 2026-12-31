import type { DetailConfig } from "./config";
import { createDetailController, type DetailController } from "./core";
import { warnBeforeReset, watchUnsaved } from "../shared/unsaved";
import { htmlRenderer } from "./html-renderer";
import type { DetailRenderer, MountedDetail } from "./renderer";
import { BaseElement, registerElement } from "../shared/element";

/**
 * <trope-detail>: one item on its own page. Give it a config, then set `item` (and `error`) from
 * your app. Renders into light DOM. Call focus() when your app navigates to it.
 */
export class TropeDetailElement extends BaseElement {
  #config?: DetailConfig<any, string>;
  #renderer: DetailRenderer = htmlRenderer;
  #controller?: DetailController<any>;
  #mounted?: MountedDetail;
  #item?: unknown;
  #error?: string;
  #focusWanted = false;
  #unwatch?: () => void;

  get config(): DetailConfig<any, string> | undefined {
    return this.#config;
  }
  set config(config: DetailConfig<any, string> | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.unsaved, config);
    this.#config = config;
    this.#remount();
  }

  /**
   * The app's item. Undefined means it's still loading, and null that there's no such item. Set a
   * new object when it changes: the same one again does nothing, and tropes never changes it.
   */
  get item(): any {
    return this.#item;
  }
  set item(item: unknown) {
    if (item === this.#item) return;
    this.#item = item;
    this.#controller?.setItem(item);
  }

  /** A message to show, e.g. that loading failed. Undefined clears it. */
  get error(): string | undefined {
    return this.#error;
  }
  set error(message: string | undefined) {
    if (message === this.#error) return;
    this.#error = message;
    this.#controller?.setError(message);
  }

  get renderer(): DetailRenderer {
    return this.#renderer;
  }
  set renderer(renderer: DetailRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): DetailController<any> | undefined {
    return this.#controller;
  }

  /**
   * Move focus to the item's heading, now or once the item arrives; call it after your app navigates
   * here. Drawing the element never moves focus by itself, since on a fresh page load it shouldn't.
   */
  override focus(): void {
    if (this.#mounted) this.#mounted.focus();
    else this.#focusWanted = true;
  }

  /** Whether leaving now would lose changes in the edit form. False while they're being saved, and after. */
  get unsaved(): boolean {
    return this.#controller?.getState().unsaved ?? false;
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#teardown();
  }

  #teardown() {
    this.#mounted?.unmount();
    this.#mounted = undefined;
    this.#controller = undefined;
    this.#unwatch?.();
    this.#unwatch = undefined;
  }

  #remount() {
    this.#teardown();
    if (!this.isConnected || !this.#config) return;
    const controller = createDetailController(this.#config);
    if (this.#error !== undefined) controller.setError(this.#error);
    controller.setItem(this.#item);
    this.#controller = controller;
    this.#mounted = this.#renderer.mount(this, controller);
    this.#unwatch = watchUnsaved(controller, this.#config.onUnsaved);
    if (this.#focusWanted) {
      this.#focusWanted = false;
      this.#mounted.focus();
    }
  }
}

export function defineDetailElement(tagName = "trope-detail"): void {
  registerElement(tagName, TropeDetailElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-detail": TropeDetailElement;
  }
}
