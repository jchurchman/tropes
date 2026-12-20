import type { AuthController } from "./core";

/**
 * An adapter that draws an auth controller into a host element. Returns a function that removes
 * what it drew. Semantic HTML is the first; component-library renderers implement the same shape.
 */
export interface AuthRenderer {
  mount(host: HTMLElement, controller: AuthController): () => void;
}
