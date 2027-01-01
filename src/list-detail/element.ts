import type { ListDetailConfig } from "./config";
import { createListDetailController, type ListDetailController } from "./core";
import { warnBeforeReset, watchUnsaved } from "../shared/unsaved";
import { htmlRenderer } from "./html-renderer";
import type { MountedDetail } from "../detail/renderer";
import type { ListDetailRenderer } from "./renderer";
import type { Query } from "../shared/query";
import { BaseElement, isMoving, registerElement } from "../shared/element";
import { serverMarkup, takeOver } from "../shared/server-markup";
import { startItems } from "../shared/start";

/**
 * <trope-list-detail>: give it a config (and optionally a renderer) as properties, and set `items`
 * and `openId` from your app. Renders into light DOM. It never reads or changes the URL: clicks go
 * to the config's `onNavigate`.
 */
export class TropeListDetailElement extends BaseElement {
  #config?: ListDetailConfig<any, string>;
  #renderer: ListDetailRenderer = htmlRenderer;
  #controller?: ListDetailController<any>;
  #items?: readonly any[];
  #error?: string;
  #query?: Query;
  #openId?: string | null;
  #mounted?: MountedDetail;
  #focusWanted = false;
  #unwatch?: () => void;

  get config(): ListDetailConfig<any, string> | undefined {
    return this.#config;
  }
  set config(config: ListDetailConfig<any, string> | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.unsaved, config);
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
    if (!this.#controller) this.#remount();
  }

  /**
   * The search and filters to show. With `onQuery` in the config your app holds them: set this each time
   * onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
   * nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.
   */
  get query(): Query | undefined {
    return this.#query;
  }
  set query(query: Query | undefined) {
    this.#query = query;
    this.#controller?.setQuery(query);
  }

  /** A message to show when loading failed. Any items already on screen stay. Undefined clears it. */
  get error(): string | undefined {
    return this.#error;
  }
  set error(message: string | undefined) {
    if (message === this.#error) return;
    this.#error = message;
    if (this.#controller) this.#controller.setError(message);
    else this.#remount();
  }

  /**
   * The open item's id, or null for the list. Set it from your URL, on load and whenever it changes.
   * An id that isn't in `items` shows "doesn't exist" once they've loaded.
   */
  get openId(): string | null | undefined {
    return this.#openId;
  }
  set openId(id: string | null | undefined) {
    this.#openId = id;
    this.#controller?.setOpenId(id);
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

  /**
   * Move focus to the open item's heading (once it has loaded), or to the list. Call it when your
   * router mounts the element during in-app navigation; changes to `openId` after the first move
   * focus by themselves.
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
    if (!isMoving()) this.#remount();
  }

  disconnectedCallback() {
    if (isMoving()) return;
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
    // Rather than replace a server's drawing with "Loading…", leave it until there's something to show.
    if (this.#items === undefined && this.#error === undefined && !this.#config.items && serverMarkup(this).length) return;

    const controller = createListDetailController(this.#config);
    startItems(controller, this.#config, { items: this.#items, query: this.#query, error: this.#error });
    controller.setOpenId(this.#openId);
    const finish = takeOver(this);
    this.#mounted = this.#renderer.mount(this, controller);
    this.#unwatch = watchUnsaved(controller, this.#config.onUnsaved);
    this.#controller = controller;
    finish();
    if (this.#focusWanted) {
      this.#focusWanted = false;
      this.#mounted.focus();
    }
  }
}

export function defineListDetailElement(tagName = "trope-list-detail"): void {
  registerElement(tagName, TropeListDetailElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-list-detail": TropeListDetailElement;
  }
}
