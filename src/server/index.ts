import { draw, type ServerProps, type TropeTag } from "./draw";
import { ServerElement, ServerHtml } from "./dom";

export type { ServerProps, TropeTag } from "./draw";

/** A shell's content, as HTML. It's put in as it is, so it has to be safe. */
export interface ShellHtml {
  /** What goes in the shell's <main>. */
  children?: string;
  /** What goes in its header. */
  actions?: string;
}

export interface RenderOptions {
  /** Attributes for the element itself, such as `class`. Give each trope of a page its own `id` if two share a name. */
  attributes?: Record<string, string>;
  /** The language for dates and numbers, such as "en-GB". Default: the server's. In the browser, readers get their own. */
  locale?: string;
}

/** What a config is called, to tell the ids of a page's tropes apart. */
function nameOf(config: object): string {
  const { name, mode } = config as { name?: string | { singular: string }; mode?: string };
  const text = (typeof name === "object" ? name.singular : name) ?? mode ?? "";
  return ["server", text.toLowerCase().replace(/[^a-z0-9]+/g, "-")].filter(Boolean).join("-");
}

/**
 * One trope as HTML, for a server or a static site build: the same markup the element draws in a
 * browser, which the element takes over there once it's given its `config`.
 */
export function renderTrope<Tag extends TropeTag>(
  tag: Tag,
  props: ServerProps[Tag] & (Tag extends "trope-shell" ? ShellHtml : unknown),
  { attributes = {}, locale }: RenderOptions = {},
): string {
  const { children, actions } = props as ShellHtml;
  const content = { main: children ? [new ServerHtml(children)] : [], actions: actions ? [actionsBox(actions)] : [] };
  const host = draw(tag, props, { id: attributes.id ?? nameOf(props.config), locale }, content);
  for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value);
  return host.toHtml();
}

/** The browser's shell finds its actions by their slot, so they're wrapped in one element that has it. */
function actionsBox(html: string): ServerElement {
  const box = new ServerElement("div");
  box.setAttribute("slot", "actions");
  box.setAttribute("style", "display:contents");
  box.append(new ServerHtml(html));
  return box;
}
