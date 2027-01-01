import type { ShellConfig } from "./config";
import { htmlRenderer, type MountedShell, type ShellRenderer } from "./html-renderer";
import { BaseElement, isMoving, keepDrawn, registerElement } from "../shared/element";
import { ACTIONS, MAIN, SERVER, serverMarkup, takeOver } from "../shared/server-markup";

const isAction = (node: Node) => node instanceof Element && node.getAttribute("slot") === "actions";

/**
 * <trope-shell>: wraps the page content you put inside it in <main> and draws the header,
 * optional sidebar and footer around it from `config`. Direct children with slot="actions" go in the
 * header instead. Light DOM. Set `current` whenever your app navigates; it never watches the URL itself.
 *
 * Frameworks add and remove an element's children by calling appendChild, insertBefore, removeChild and
 * replaceChild on it. The shell has moved its children, so it carries those calls out where they went.
 *
 * A server puts the children in <main> itself (see tropes/server). Until `config` is set, that markup
 * stays, and the shell tells a framework looking for its children, through `firstChild`, where they are.
 */
export class TropeShellElement extends BaseElement {
  #config?: ShellConfig;
  #renderer: ShellRenderer = htmlRenderer;
  #mounted?: MountedShell;
  /** What a server drew is still showing, and `#mounted` stands for it. */
  #served = false;
  /** While mounted: the page's own children, actions included, in the order the page has them. */
  #children: Node[] = [];
  #current?: string;

  get config(): ShellConfig | undefined {
    return this.#config;
  }
  set config(config: ShellConfig | undefined) {
    this.#config = config;
    this.#remount();
  }

  get renderer(): ShellRenderer {
    return this.#renderer;
  }
  set renderer(renderer: ShellRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  /**
   * The current page's URL, which links are marked against. Until you set it, the address when the
   * shell was drawn. Set it whenever your app navigates without loading a new page.
   */
  get current(): string | undefined {
    return this.#current;
  }
  set current(current: string | undefined) {
    this.#current = current;
    this.#mounted?.setCurrent(current ?? location.href);
  }

  connectedCallback() {
    if (!isMoving()) this.#remount();
  }

  disconnectedCallback() {
    if (!this.#served && !isMoving()) this.#unmount();
  }

  /** The first of the page's own children, while a server's markup is still around them. */
  override get firstChild(): ChildNode | null {
    this.#adopt();
    return this.#served ? ((this.#children[0] as ChildNode | undefined) ?? null) : super.firstChild;
  }

  override appendChild<T extends Node>(node: T): T {
    return this.insertBefore(node, null);
  }

  override insertBefore<T extends Node>(node: T, before: Node | null): T {
    this.#adopt();
    const mounted = this.#mounted;
    if (!mounted) return super.insertBefore(node, before);
    if (node === (before as Node | null)) return node;
    if (before && !this.#children.includes(before)) {
      // One the page put next to the others by itself, or not a child at all, which throws.
      const box = this.#boxOf(before);
      return box ? box.insertBefore(node, before) : super.insertBefore(node, before);
    }
    for (const child of node instanceof DocumentFragment ? [...node.childNodes] : [node]) {
      this.#children = this.#children.filter((c) => c !== child);
      const at = before ? this.#children.indexOf(before) : this.#children.length;
      const box = isAction(child) ? mounted.actions : mounted.main;
      const next = this.#children.slice(at).find((c) => c.parentNode === box);
      this.#children.splice(at, 0, child);
      box.insertBefore(child, next ?? null);
    }
    this.#syncActions();
    return node;
  }

  override removeChild<T extends Node>(node: T): T {
    this.#adopt();
    const box = this.#boxOf(node);
    if (!box) return super.removeChild(node);
    this.#children = this.#children.filter((child) => child !== node);
    box.removeChild(node);
    this.#syncActions();
    return node;
  }

  override replaceChild<T extends Node>(node: Node, old: T): T {
    this.#adopt();
    if (!this.#mounted) return super.replaceChild(node, old);
    if (node === (old as Node)) return old;
    this.insertBefore(node, old);
    return this.removeChild(old);
  }

  /** Where the shell put a child of the page's, if it's there. */
  #boxOf(node: Node): HTMLElement | undefined {
    return [this.#mounted?.main, this.#mounted?.actions].find((box) => box && box === node.parentNode);
  }

  #syncActions() {
    const { actions } = this.#mounted!;
    actions.hidden = !actions.hasChildNodes();
  }

  /**
   * Take a server's markup for the shell's own, until there's a config to draw from. Done when first needed,
   * because an element can be connected before the browser has read what's inside it.
   */
  #adopt() {
    if (this.#mounted || !this.isConnected) return;
    const [root] = serverMarkup(this);
    const main = root?.querySelector<HTMLElement>(`[${MAIN}]`);
    const actions = root?.querySelector<HTMLElement>(`[${ACTIONS}]`);
    if (!main || !actions) return;
    this.#children = [...actions.childNodes, ...main.childNodes];
    this.#served = true;
    // From the last of the actions, a framework goes on to the content, as if they were side by side.
    const last = actions.lastChild;
    if (last) Object.defineProperty(last, "nextSibling", { configurable: true, get: () => main.firstChild });
    this.#mounted = {
      main,
      actions,
      setCurrent() {},
      unmount: () => {
        this.#served = false;
        if (last) Reflect.deleteProperty(last, "nextSibling");
        root!.removeAttribute(SERVER);
        this.append(...actions.childNodes, ...main.childNodes);
        root!.remove();
      },
    };
  }

  #unmount() {
    const mounted = this.#mounted;
    if (!mounted) return;
    this.#mounted = undefined; // so that the renderer's own changes are the browser's
    mounted.unmount();
    // The renderer hands children back grouped, so restore the page's order if nothing else changed it.
    const known = new Set(this.#children);
    if (known.size === this.childNodes.length && [...this.childNodes].every((node) => known.has(node))) this.append(...this.#children);
  }

  #remount() {
    if (!this.isConnected || !this.#config) {
      if (!this.#served) this.#unmount();
      return;
    }
    this.#adopt();
    const finish = takeOver(this, this.#children);
    const config = this.#config;
    keepDrawn(() => this.#redraw(config));
    finish();
  }

  #redraw(config: ShellConfig) {
    this.#unmount();
    const nodes = [...this.childNodes];
    const content = nodes.filter((node) => !isAction(node));
    this.#children = nodes;
    this.#mounted = this.#renderer.mount(this, config, content, this.#current ?? location.href, nodes.filter(isAction));
    this.#syncActions();
  }
}

export function defineShellElement(tagName = "trope-shell"): void {
  registerElement(tagName, TropeShellElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-shell": TropeShellElement;
  }
}
