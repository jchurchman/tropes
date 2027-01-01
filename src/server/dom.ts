/**
 * Just enough of the DOM for a renderer to draw once and be read back as HTML. It has what building
 * elements needs (creating them, their properties and attributes, adding and removing children) and
 * nothing that looks around a finished page.
 */

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAW_TEXT = new Set(["script", "style"]);

/** Properties that set an attribute, with the attribute's name where it differs. */
const TEXT: Record<string, string> = {
  className: "class", htmlFor: "for", tabIndex: "tabindex", dateTime: "datetime", inputMode: "inputmode", colSpan: "colspan",
  rowSpan: "rowspan", maxLength: "maxlength", minLength: "minlength", srcset: "srcset", referrerPolicy: "referrerpolicy",
  ariaLabel: "aria-label", ariaHidden: "aria-hidden", ariaCurrent: "aria-current", ariaDescription: "aria-description",
  // These say true or false in words, unlike the ones in FLAGS.
  spellcheck: "spellcheck", draggable: "draggable", contentEditable: "contenteditable",
};
for (const name of ("id title lang dir role slot href target rel download hreflang ping src alt sizes loading decoding width height " +
  "type name method action scope rows cols min max step placeholder label autocomplete autocapitalize pattern accept popover cite start").split(" ")) {
  TEXT[name] = name;
}
const FLAGS: Record<string, string> = { noValidate: "novalidate", readOnly: "readonly" };
for (const name of "hidden disabled required checked open multiple selected inert autofocus reversed controls muted loop".split(" ")) {
  FLAGS[name] = name;
}

const escapeText = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const escapeAttribute = (text: string) => escapeText(text).replace(/"/g, "&quot;");
const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

export abstract class ServerNode {
  childNodes: ServerNode[] = [];
  parentNode: ServerNode | null = null;
  readonly isConnected = false;

  abstract toHtml(): string;
  protected abstract copy(): ServerNode;

  append(...nodes: (ServerNode | string)[]) {
    for (const node of nodes) this.insertBefore(typeof node === "string" ? new ServerText(node) : node, null);
  }
  prepend(...nodes: (ServerNode | string)[]) {
    const first = this.childNodes[0] ?? null;
    for (const node of nodes) this.insertBefore(typeof node === "string" ? new ServerText(node) : node, first);
  }
  appendChild<T extends ServerNode>(node: T): T {
    return this.insertBefore(node, null);
  }
  insertBefore<T extends ServerNode>(node: T, before: ServerNode | null): T {
    for (const child of node instanceof ServerFragment ? [...node.childNodes] : [node]) {
      child.remove();
      child.parentNode = this;
      this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, child);
    }
    return node;
  }
  removeChild<T extends ServerNode>(node: T): T {
    node.remove();
    return node;
  }
  replaceChildren(...nodes: (ServerNode | string)[]) {
    for (const child of [...this.childNodes]) child.remove();
    this.append(...nodes);
  }
  remove() {
    const siblings = this.parentNode?.childNodes;
    siblings?.splice(siblings.indexOf(this), 1);
    this.parentNode = null;
  }
  contains(node: ServerNode | null): boolean {
    for (let at = node; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  hasChildNodes() {
    return this.childNodes.length > 0;
  }
  cloneNode(deep = false): ServerNode {
    const copy = this.copy();
    if (deep) copy.append(...this.childNodes.map((child) => child.cloneNode(true)));
    return copy;
  }
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes.at(-1) ?? null;
  }
  get textContent(): string {
    return this.childNodes.map((child) => child.textContent).join("");
  }
  set textContent(text: string | null) {
    this.replaceChildren(...(text ? [String(text)] : []));
  }
  /** A server draws once, so there's nobody to listen for. */
  addEventListener() {}
  removeEventListener() {}
}

class ServerText extends ServerNode {
  constructor(readonly data: string) {
    super();
  }
  override get textContent() {
    return this.data;
  }
  copy() {
    return new ServerText(this.data);
  }
  toHtml() {
    return this.parentNode instanceof ServerElement && RAW_TEXT.has(this.parentNode.localName) ? this.data : escapeText(this.data);
  }
}

/** HTML set as text, kept as it is. */
export class ServerHtml extends ServerNode {
  constructor(readonly html: string) {
    super();
  }
  copy() {
    return new ServerHtml(this.html);
  }
  toHtml() {
    return this.html;
  }
}

class ServerFragment extends ServerNode {
  copy() {
    return new ServerFragment();
  }
  toHtml() {
    return this.childNodes.map((child) => child.toHtml()).join("");
  }
}

export class ServerElement extends ServerNode {
  readonly attributes = new Map<string, string>();
  readonly tagName: string;
  /** Where a <template> keeps its children. */
  readonly content?: ServerFragment;
  readonly style = styleOf(this.attributes);
  readonly dataset = datasetOf(this.attributes);

  constructor(readonly localName: string) {
    super();
    this.tagName = localName.toUpperCase();
    if (localName === "template") this.content = new ServerFragment();
  }

  setAttribute(name: string, value: unknown) {
    this.attributes.set(name, String(value));
  }
  getAttribute(name: string) {
    return this.attributes.get(name) ?? null;
  }
  hasAttribute(name: string) {
    return this.attributes.has(name);
  }
  removeAttribute(name: string) {
    this.attributes.delete(name);
  }
  toggleAttribute(name: string, on = !this.attributes.has(name)) {
    if (on) this.attributes.set(name, "");
    else this.attributes.delete(name);
    return on;
  }

  get classList() {
    const names = () => (this.getAttribute("class") ?? "").split(/\s+/).filter(Boolean);
    const set = (next: string[]) => this.setAttribute("class", next.join(" "));
    const add = (...added: string[]) => set([...new Set([...names(), ...added])]);
    const remove = (...removed: string[]) => set(names().filter((name) => !removed.includes(name)));
    const contains = (name: string) => names().includes(name);
    const toggle = (name: string, on = !contains(name)) => {
      if (on) add(name);
      else if (contains(name)) remove(name);
      return on;
    };
    return { add, remove, contains, toggle };
  }

  get children() {
    return this.childNodes.filter((child) => child instanceof ServerElement);
  }
  get childElementCount() {
    return this.children.length;
  }
  /** A <select>'s. */
  get options() {
    return this.children;
  }

  get value(): string {
    return this.getAttribute("value") ?? (this.localName === "option" ? this.textContent : "");
  }
  set value(value: unknown) {
    this.setAttribute("value", value ?? "");
  }

  get innerHTML() {
    return (this.content ?? this).childNodes.map((child) => child.toHtml()).join("");
  }
  set innerHTML(html: string) {
    (this.content ?? this).replaceChildren(new ServerHtml(html));
  }
  get outerHTML() {
    return this.toHtml();
  }

  focus() {}
  querySelector(): never {
    throw new Error("tropes/server: there's no page to search while drawing on a server, so a renderer or `render` can't use querySelector");
  }
  querySelectorAll(): never {
    return this.querySelector();
  }

  copy() {
    const copy = new ServerElement(this.localName);
    for (const [name, value] of this.attributes) copy.setAttribute(name, value);
    if (this.content) copy.content!.append(this.content.cloneNode(true));
    return copy;
  }

  toHtml() {
    const { localName } = this;
    // HTML keeps these two's values in what's inside them.
    const valueInside = localName === "select" || localName === "textarea";
    let html = `<${localName}`;
    for (const [name, value] of this.attributes) {
      if (valueInside && name === "value") continue;
      html += value === "" && name !== "value" && name !== "alt" ? ` ${name}` : ` ${name}="${escapeAttribute(value)}"`;
    }
    if (VOID.has(localName)) return `${html}>`;
    if (localName === "select") {
      for (const option of this.options) option.toggleAttribute("selected", this.value !== "" && option.value === this.value);
    }
    // The parser drops a line break right after <textarea>.
    return `${html}>${localName === "textarea" ? `\n${escapeText(this.value)}` : this.innerHTML}</${localName}>`;
  }
}

for (const [property, attribute] of Object.entries(TEXT)) {
  Object.defineProperty(ServerElement.prototype, property, {
    get(this: ServerElement) {
      return this.getAttribute(attribute) ?? "";
    },
    set(this: ServerElement, value: unknown) {
      this.setAttribute(attribute, value);
    },
  });
}
for (const [property, attribute] of Object.entries(FLAGS)) {
  Object.defineProperty(ServerElement.prototype, property, {
    get(this: ServerElement) {
      return this.hasAttribute(attribute);
    },
    set(this: ServerElement, on: unknown) {
      this.toggleAttribute(attribute, !!on);
    },
  });
}

function datasetOf(attributes: Map<string, string>): Record<string, string> {
  const attribute = (name: string | symbol) => `data-${kebab(String(name))}`;
  return new Proxy({}, {
    get: (_, name) => attributes.get(attribute(name)),
    has: (_, name) => attributes.has(attribute(name)),
    set: (_, name, value) => !!attributes.set(attribute(name), String(value)),
    deleteProperty: (_, name) => attributes.delete(attribute(name)) || true,
  });
}

function styleOf(attributes: Map<string, string>): Record<string, unknown> {
  const rules = new Map<string, string>();
  const set = (name: string, value: unknown) => {
    if (value === "" || value === null || value === undefined) rules.delete(name);
    else rules.set(name, String(value));
    attributes.set("style", [...rules].map(([rule, to]) => `${rule}:${to}`).join(";"));
  };
  return new Proxy({}, {
    get: (_, name) => (name === "setProperty" ? set : name === "cssText" ? (attributes.get("style") ?? "") : (rules.get(kebab(String(name))) ?? "")),
    set(_, name, value) {
      if (name === "cssText") {
        rules.clear();
        attributes.set("style", String(value));
      } else set(kebab(String(name)), value);
      return true;
    },
  });
}

/** Stands in for `document` while a renderer draws. */
export const serverDocument = {
  activeElement: null,
  createElement: (tag: string) => new ServerElement(tag.toLowerCase()),
  createElementNS: (_: string, tag: string) => new ServerElement(tag),
  createTextNode: (text: string) => new ServerText(String(text)),
  createDocumentFragment: () => new ServerFragment(),
  importNode: (node: ServerNode, deep = false) => node.cloneNode(deep),
};
