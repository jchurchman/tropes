import type { MountedDetail } from "../detail/renderer";
import type { ListDetailController } from "./core";

/**
 * An adapter that draws a list-detail controller into a host element. Returns `focus()`, for the open
 * item's heading or the list, and `unmount()`. Semantic HTML is the first; component-library renderers implement the
 * same shape.
 */
export interface ListDetailRenderer {
  mount<Item>(host: HTMLElement, controller: ListDetailController<Item>): MountedDetail;
}
