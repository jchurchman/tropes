"use client";
/**
 * React components for the elements, which also draw on a server. To write the elements themselves in JSX,
 * `import type {} from "tropes/react"` has their types.
 */
import type { DetailedHTMLProps, HTMLAttributes } from "react";
import type { TropeAuthElement } from "../auth/index";
import type { TropeBoardElement } from "../board/index";
import type { TropeDetailElement } from "../detail/index";
import type { TropeFormElement } from "../form/index";
import type { TropeListDetailElement } from "../list-detail/index";
import type { TropeShellElement } from "../shell/index";
import type { TropeTableElement } from "../table/index";
import type { TropeWizardElement } from "../wizard/index";
import { drawHtml, drawShell } from "./server";
import { server } from "./server-hook";

Object.assign(server, { html: drawHtml, shell: drawShell });

export * from "./components";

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
