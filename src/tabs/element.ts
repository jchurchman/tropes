import { mountTabs, type MountedTabs, type TabsConfig } from "./tabs";

export interface TabChangeDetail {
  id: string;
}

/**
 * <trope-tabs>: give it a config as a property. Without `config.tabs`, its children marked
 * `data-tab="Label"` (or holding a heading) become the tabs. Light DOM. Fires
 * "trope-tabs:change" (bubbling, composed) when another tab opens.
 */
export class TropeTabsElement extends HTMLElement {
  #config?: TabsConfig;
  #mounted?: MountedTabs;

  get config(): TabsConfig | undefined {
    return this.#config;
  }
  set config(config: TabsConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  /** The open tab's id. */
  get selected(): string | undefined {
    return this.#mounted?.selected();
  }
  set selected(id: string | undefined) {
    if (id) this.#mounted?.select(id);
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#mounted?.unmount();
    this.#mounted = undefined;
  }

  #remount() {
    this.#mounted?.unmount();
    this.#mounted = undefined;
    if (!this.isConnected || !this.#config) return;
    this.#mounted = mountTabs(this, this.#config, (id) =>
      this.dispatchEvent(new CustomEvent<TabChangeDetail>("trope-tabs:change", { detail: { id }, bubbles: true, composed: true })),
    );
  }
}

export function defineTabsElement(tagName = "trope-tabs"): void {
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends TropeTabsElement {});
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-tabs": TropeTabsElement;
  }
}
