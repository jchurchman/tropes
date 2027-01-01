import { createElement, Fragment, type ReactNode } from "react";
import { draw, type ServerProps, type TropeTag } from "../server/draw";
import { ServerElement, ServerNode } from "../server/dom";

export function drawHtml(tag: TropeTag, props: Record<string, unknown>, options: { id: string; locale?: string }): string {
  return draw(tag, props as ServerProps[TropeTag], options).innerHTML;
}

/** Stands where React's own children go. */
class Slot extends ServerNode {
  constructor(readonly children: ReactNode) {
    super();
  }
  copy() {
    return new Slot(this.children);
  }
  toHtml() {
    return "";
  }
}

/** The shell's markup as React elements, because the page inside it has to be React's. */
export function drawShell(props: Record<string, unknown>, id: string, actions: ReactNode, children: ReactNode): ReactNode {
  const content = { main: [new Slot(children)], actions: actions ? [new Slot(actions)] : [] };
  const host = draw("trope-shell", props as ServerProps["trope-shell"], { id }, content);
  return createElement(Fragment, null, ...host.children.map(toReact));
}

const hasSlot = (node: ServerNode): boolean => node instanceof Slot || node.childNodes.some(hasSlot);

function toReact(node: ServerNode): ReactNode {
  if (node instanceof Slot) return node.children;
  if (!(node instanceof ServerElement)) return node.textContent;
  const props = Object.fromEntries([...node.attributes].map(([name, value]) => attribute(name, value)));
  if (hasSlot(node)) return createElement(node.localName, props, ...node.childNodes.map(toReact));
  const html = node.innerHTML;
  return createElement(node.localName, html ? { ...props, dangerouslySetInnerHTML: { __html: html } } : props);
}

const NAMES: Record<string, string> = { class: "className", for: "htmlFor", tabindex: "tabIndex" };
const FLAGS = new Set(["hidden", "inert", "open", "disabled"]);

function attribute(name: string, value: string): [string, unknown] {
  if (name === "style") {
    const rules = value.split(";").filter(Boolean).map((rule) => {
      const [property = "", ...rest] = rule.split(":");
      return [property.trim().replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()), rest.join(":").trim()];
    });
    return [name, Object.fromEntries(rules)];
  }
  return [NAMES[name] ?? name, FLAGS.has(name) ? true : value];
}
