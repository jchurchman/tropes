import {
  createElement,
  Fragment,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { defineAuthElement, type TropeAuthElement } from "../auth/index";
import { defineBoardElement, type TropeBoardElement } from "../board/index";
import { defineDetailElement, type TropeDetailElement } from "../detail/index";
import { defineFormElement, type TropeFormElement } from "../form/index";
import { defineListDetailElement, type TropeListDetailElement } from "../list-detail/index";
import type { TropeTag } from "../server/draw";
import { defineShellElement, type TropeShellElement } from "../shell/index";
import { defineTableElement, type TropeTableElement } from "../table/index";
import { defineWizardElement, type TropeWizardElement } from "../wizard/index";
import { onServer, server } from "./server-hook";

/** An element's own properties, with any attributes for it. */
export type TropeProps<Element extends HTMLElement, Props extends keyof Element> = Omit<
  HTMLAttributes<Element>,
  "children" | "dangerouslySetInnerHTML" | Props
> & { [Prop in Props]?: Element[Prop] } & {
  config: Element["config" & keyof Element];
  ref?: Ref<Element>;
  /** The language for dates and numbers in the server's HTML, such as "en-GB". In the browser, readers get their own. */
  locale?: string;
} & {
  /** The element's own events, such as `ontrope-form:success`. */
  [Event in `ontrope-${string}`]?: (event: any) => void;
};

type Values = Record<string, unknown>;

/** A prop for one of our elements' own events. */
const EVENT = /^on(trope-.+)$/;

/** Split what's for the element's properties from what React should put on it. */
function split(props: Values, names: readonly string[]): { own: Values; rest: Values } {
  const own: Values = {};
  const rest: Values = {};
  for (const [name, value] of Object.entries(props)) (names.includes(name) || EVENT.test(name) ? own : rest)[name] = value;
  return { own, rest };
}

/**
 * Set the properties and listen for our events ourselves, because React does neither when it takes over a
 * server's HTML. `config` comes last, so that the first drawing has everything.
 */
function useProperties(names: readonly string[], own: Values, ref: Ref<HTMLElement> | undefined) {
  const element = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => element.current!, []);
  useLayoutEffect(() => {
    const target = element.current as unknown as Values;
    for (const name of names) {
      // An element without a renderer of its own has the default one, which undefined shouldn't clear.
      if (name === "renderer" && own[name] === undefined) continue;
      if (target[name] !== own[name]) target[name] = own[name];
    }
  });
  const events = Object.keys(own).filter((name) => EVENT.test(name));
  const handlers = useRef(own);
  useLayoutEffect(() => void (handlers.current = own));
  useLayoutEffect(() => {
    const stop = new AbortController();
    for (const name of events) {
      const handle = (event: Event) => (handlers.current[name] as ((event: Event) => void) | undefined)?.(event);
      element.current!.addEventListener(name.replace(EVENT, "$1"), handle, { signal: stop.signal });
    }
    return () => stop.abort();
  }, [events.join()]);
  return element;
}

function component<Element extends HTMLElement, Props extends keyof Element & string>(tag: TropeTag, define: () => void, props: readonly Props[]) {
  const names = [...props, "renderer", "config"];
  return function Trope({ ref, locale, ...all }: TropeProps<Element, Props | ("renderer" & keyof Element)>): ReactNode {
    define();
    const id = useId();
    const { own, rest } = split(all, names);
    const element = useProperties(names, own, ref as Ref<HTMLElement> | undefined);
    return createElement(tag, {
      ...rest,
      ref: element,
      // React leaves the server's HTML alone, and the element draws over it.
      suppressHydrationWarning: true,
      dangerouslySetInnerHTML: { __html: (onServer() && server.html?.(tag, own, { id, locale })) || "" },
    });
  };
}

export const TropeAuth = /* @__PURE__ */ component<TropeAuthElement, never>("trope-auth", defineAuthElement, []);
export const TropeBoard = /* @__PURE__ */ component<TropeBoardElement, "items" | "query" | "error">("trope-board", defineBoardElement, ["items", "query", "error"]);
export const TropeDetail = /* @__PURE__ */ component<TropeDetailElement, "item" | "error">("trope-detail", defineDetailElement, ["item", "error"]);
export const TropeForm = /* @__PURE__ */ component<TropeFormElement, never>("trope-form", defineFormElement, []);
export const TropeListDetail = /* @__PURE__ */ component<TropeListDetailElement, "items" | "query" | "openId" | "error">(
  "trope-list-detail",
  defineListDetailElement,
  ["items", "query", "openId", "error"],
);
export const TropeTable = /* @__PURE__ */ component<TropeTableElement, "items" | "query" | "error">("trope-table", defineTableElement, ["items", "query", "error"]);
export const TropeWizard = /* @__PURE__ */ component<TropeWizardElement, never>("trope-wizard", defineWizardElement, []);

const SHELL = ["current", "renderer", "config"];

export type TropeShellProps = Omit<TropeProps<TropeShellElement, "current" | "renderer">, "locale"> & {
  /** The page, for the shell's <main>. */
  children?: ReactNode;
  /** What goes in the header, after the nav, such as a "Sign out" button. */
  actions?: ReactNode;
};

/** <trope-shell> around the page. On a server, pass `current`: there's no address bar to read it from. */
export function TropeShell({ ref, children, actions, ...all }: TropeShellProps): ReactNode {
  defineShellElement();
  const id = useId();
  const { own, rest } = split(all, SHELL);
  const element = useProperties(SHELL, own, ref as Ref<HTMLElement> | undefined);
  const box = actions === undefined || actions === null ? null : createElement("div", { slot: "actions", style: { display: "contents" } }, actions);
  const content =
    onServer() && server.shell ? server.shell(own, id, box, children) : inPlace(own.config as TropeShellElement["config"], box, children);
  return createElement("trope-shell", { ...rest, ref: element }, content);
}

/**
 * The browser's children, without the header and footer that a server draws around them. React numbers its
 * ids (useId) by position, so each sits as deep and as far along as in the server's markup: the actions are
 * third of three in the header, which is second of four, and so on.
 */
function inPlace(config: TropeShellElement["config"], actions: ReactNode, children: ReactNode): ReactNode {
  const body = config?.sidebar?.length ? [null, createElement(Fragment, null, children)] : [createElement(Fragment, null, children)];
  return createElement(
    Fragment,
    null,
    null,
    createElement(Fragment, null, null, null, actions),
    createElement(Fragment, null, ...body),
    null,
  );
}
