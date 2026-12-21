import type { DetailController } from "./core";

/** What a mounted renderer gives back: a way to move focus to it, and to remove it. */
export interface MountedDetail {
  /** Focus the heading, now or as soon as the item (or "doesn't exist") is shown. */
  focus(): void;
  unmount(): void;
}

/**
 * An adapter that draws a detail controller into a host element. Semantic HTML is the first;
 * component-library renderers implement the same shape.
 */
export interface DetailRenderer {
  mount<Item>(host: HTMLElement, controller: DetailController<Item>): MountedDetail;
}
