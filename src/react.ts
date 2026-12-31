/**
 * Types for writing the elements in React's JSX: `import type {} from "tropes/react"` once in your app.
 * There's no code here, and tropes doesn't need React. React 19 sets these props as properties.
 */
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { TropeAuthElement } from "./auth/index";
import type { TropeBoardElement } from "./board/index";
import type { TropeDetailElement } from "./detail/index";
import type { TropeFormElement } from "./form/index";
import type { TropeListDetailElement } from "./list-detail/index";
import type { TropeShellElement } from "./shell/index";
import type { TropeTableElement } from "./table/index";
import type { TropeWizardElement } from "./wizard/index";

/** An HTML element's usual props, plus the element's own properties. */
type Trope<Element, Props extends keyof Element> = DetailedHTMLProps<HTMLAttributes<Element>, Element> & {
  [Prop in Props]?: Element[Prop];
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "trope-auth": Trope<TropeAuthElement, "config" | "renderer">;
      "trope-board": Trope<TropeBoardElement, "config" | "items" | "query" | "error" | "renderer">;
      "trope-detail": Trope<TropeDetailElement, "config" | "item" | "error" | "renderer">;
      "trope-form": Trope<TropeFormElement, "config" | "renderer">;
      "trope-list-detail": Trope<TropeListDetailElement, "config" | "items" | "query" | "openId" | "error" | "renderer">;
      "trope-shell": Trope<TropeShellElement, "config" | "current" | "renderer">;
      "trope-table": Trope<TropeTableElement, "config" | "items" | "query" | "error" | "renderer">;
      "trope-wizard": Trope<TropeWizardElement, "config" | "renderer">;
    }
  }
}
