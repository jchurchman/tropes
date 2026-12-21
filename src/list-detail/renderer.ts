import type { ListDetailController } from "./core";

/**
 * An adapter that draws a list-detail controller into a host element. Returns a function that
 * removes what it drew. Semantic HTML is the first; component-library renderers implement the
 * same shape.
 */
export interface ListDetailRenderer {
  mount<Item>(host: HTMLElement, controller: ListDetailController<Item>): () => void;
}
