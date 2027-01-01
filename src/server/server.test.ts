// @vitest-environment node
import { Window } from "happy-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createFormController, defineForm, htmlRenderer as formRenderer } from "../form";
import { authForm, defineAuth } from "../auth";
import { mountAuth } from "../auth/view";
import { createBoardController, defineBoard, htmlRenderer as boardRenderer } from "../board";
import { createDetailController, defineDetail, htmlRenderer as detailRenderer } from "../detail";
import { createListDetailController, defineListDetail, htmlRenderer as listRenderer } from "../list-detail";
import { defineShell, htmlRenderer as shellRenderer } from "../shell";
import { createTableController, defineTable, htmlRenderer as tableRenderer } from "../table";
import { createWizardController, defineWizard, htmlRenderer as wizardRenderer } from "../wizard";
import { renderTrope } from ".";

const items = [
  { id: "a", name: "Kettle <1>", room: "kitchen", value: 1234.5, bought: "2026-01-05", tags: ["old", "red"], notes: "One\n\nTwo & three", link: "https://x.dev/?a=1&b=2" },
  { id: "b", name: "Drill", room: "garage", value: 80, bought: "2025-03-01", tags: [], notes: "", link: "" },
];
const collection = {
  name: { singular: "item" },
  id: "id",
  fields: [
    { key: "id" },
    { key: "name" },
    { key: "room", options: [{ value: "kitchen", label: "Kitchen" }, { value: "garage", label: "Garage" }] },
    { key: "value", type: "number" as const },
    { key: "bought", type: "date" as const },
    { key: "tags", type: "tags" as const },
    { key: "notes", type: "longtext" as const },
    { key: "link", type: "url" as const },
  ],
  search: ["name"],
  filters: ["room", "tags"],
};
const table = defineTable({ ...collection, pageSize: 1, rowHref: (id) => `/items/${id}` });
const list = defineListDetail({ ...collection, list: { title: "name", meta: ["room"] }, itemHref: (id) => (id ? `/items/${id}` : "/items"), edit: { onSave() {} } });
const detail = defineDetail({ ...collection, title: "name", heading: 1, back: { href: "/items", label: "Back" } });
const board = defineBoard({ ...collection, title: "Rooms", board: { column: "room", title: "name", meta: ["value"] }, cardHref: (id) => `/items/${id}`, onMove() {} });
const form = defineForm({
  name: "contact",
  title: "Contact",
  fields: [
    { type: "text", name: "name", label: "Name", required: true, hint: "In full", placeholder: "Wedge" },
    { type: "email", name: "email", label: "Email" },
    { type: "number", name: "age", label: "Age", step: 0.5 },
    { type: "textarea", name: "message", label: "Message" },
    { type: "select", name: "topic", label: "Topic", options: ["Bug", "Idea"] },
    { type: "radio", name: "reply", label: "Reply?", options: ["yes", "no"] },
    { type: "checkbox", name: "days", label: "Days", options: ["mon", "tue"] },
    { type: "checkbox", name: "agree", label: "Agree" },
    { legend: "More", fields: [{ type: "text", name: "other", label: "Other", list: ["x"] }], showWhen: (v) => v.topic === "Idea" },
  ],
  initialValues: { name: 'Wedge "Red 2"', message: "\n<b>hi</b>", topic: "Bug", reply: "no", days: ["tue"], agree: true },
  onCancel() {},
  onSubmit() {},
});
const wizard = defineWizard({ name: "trip", title: "Trip", steps: [{ id: "a", title: "Who", fields: [{ type: "text", name: "who", label: "Who" }] }], onSubmit() {} });
const auth = defineAuth({ mode: "sign-in", rememberMe: true, providers: [{ id: "gh", label: "GitHub" }], onProvider() {}, links: { signUp: "/join" }, onSubmit() {} });
const shell = defineShell({
  brand: { label: "Site", href: "/", logo: "/logo.svg" },
  nav: [{ label: "Items", href: "/items" }, { label: "Loans", href: "/loans" }],
  sidebar: [{ label: "Rooms", links: [{ label: "Kitchen", href: "/items?room=kitchen" }] }],
  footer: { note: "Bye" },
});

const loaded = <C extends { setItems(i: any): void }>(controller: C) => (controller.setItems(items), controller);

/** Each trope drawn both ways: as HTML by the server, and into a browser's DOM by the same renderer. */
const cases: Record<string, [server: () => string, browser: (host: HTMLElement) => void]> = {
  table: [() => renderTrope("trope-table", { config: table, items }), (host) => tableRenderer.mount(host, loaded(createTableController(table)))],
  "table, no items yet": [() => renderTrope("trope-table", { config: table }), (host) => { const c = createTableController(table); void c.load(); tableRenderer.mount(host, c); }],
  list: [() => renderTrope("trope-list-detail", { config: list, items }), (host) => listRenderer.mount(host, loaded(createListDetailController(list)))],
  "open item": [
    () => renderTrope("trope-list-detail", { config: list, items, openId: "a" }),
    (host) => { const c = loaded(createListDetailController(list)); c.setOpenId("a"); listRenderer.mount(host, c); },
  ],
  detail: [() => renderTrope("trope-detail", { config: detail, item: items[0] }), (host) => { const c = createDetailController(detail); c.setItem(items[0]); detailRenderer.mount(host, c); }],
  board: [() => renderTrope("trope-board", { config: board, items }), (host) => boardRenderer.mount(host, loaded(createBoardController(board)))],
  form: [() => renderTrope("trope-form", { config: form }), (host) => formRenderer.mount(host, createFormController(form))],
  wizard: [() => renderTrope("trope-wizard", { config: wizard }), (host) => wizardRenderer.mount(host, createWizardController(wizard))],
  auth: [() => renderTrope("trope-auth", { config: auth }), (host) => mountAuth(host, auth, createFormController(authForm(auth)), formRenderer)],
  shell: [
    () => renderTrope("trope-shell", { config: shell, current: "https://x.dev/items" }),
    (host) => void (shellRenderer.mount(host, shell, [], "https://x.dev/items", []).actions.hidden = true),
  ],
};

const window = new Window({ url: "https://x.dev/items" });
const withBrowser = (act: () => void) => {
  vi.stubGlobal("document", window.document);
  vi.stubGlobal("location", window.location);
  act();
  vi.unstubAllGlobals();
};
afterEach(() => void vi.unstubAllGlobals());

/**
 * Tags, attributes and text, without what has to differ: ids, and values, which a browser keeps in
 * properties. happy-dom also leaves out the attributes for `draggable`, `spellcheck` and `autocapitalize`.
 */
function outline(node: Element): unknown {
  const attributes = [...node.attributes]
    .filter(({ name, value }) => !/^(id|for|list|value|checked|selected|style|aria-(labelledby|describedby|controls)|data-trope-.*|draggable|spellcheck|autocapitalize)$/.test(name) && !value.startsWith("#"))
    .map(({ name, value }) => `${name}=${value}`)
    .sort();
  const inside: unknown[] = [];
  for (const child of node.childNodes) {
    if (child.nodeType === 1) inside.push(outline(child as Element));
    else if (typeof inside.at(-1) === "string") inside.push(`${inside.pop()}${child.textContent}`);
    else if (child.textContent) inside.push(child.textContent);
  }
  return [node.tagName, attributes, node.tagName === "TEXTAREA" ? [] : inside];
}

describe("a server's drawing", () => {
  it.each(Object.keys(cases))("is the browser's: %s", (name) => {
    const [server, browser] = cases[name]!;
    const html = server();
    withBrowser(() => {
      const expected = document.createElement("div");
      browser(expected);
      const parsed = document.createElement("div");
      parsed.innerHTML = html;
      expect([...parsed.firstElementChild!.children].map(outline)).toEqual([...expected.children].map(outline));
    });
  });

  it("carries values in the HTML", () => {
    const html = renderTrope("trope-form", { config: form });
    expect(html).toContain('value="Wedge &quot;Red 2&quot;"');
    expect(html).toContain("\n\n&lt;b>hi&lt;/b></textarea>"); // the parser drops the first line break
    expect(html).toContain('<option value="Bug" selected>');
    expect(html).toMatch(/value="no" checked|checked[^>]*value="no"/);
    expect(html).not.toMatch(/value="yes"[^>]* checked/);
  });

  it("escapes text and attributes", () => {
    const html = renderTrope("trope-detail", { config: detail, item: items[0] });
    expect(html).toContain("Kettle &lt;1>");
    expect(html).toContain('href="https://x.dev/?a=1&amp;b=2"');
  });

  it("shows the query it's given", () => {
    const html = renderTrope("trope-table", { config: table, items, query: { text: "dri", filters: { room: "garage" } } });
    expect(html).toContain("Drill");
    expect(html).not.toContain("Kettle");
    expect(html).toContain('<option value="garage" selected>');
  });

  it("puts the shell's content and actions in their places, and marks the page", () => {
    const html = renderTrope("trope-shell", { config: shell, current: "/loans", children: "<h1>Loans</h1>", actions: "<button>Sign out</button>" });
    expect(html).toMatch(/<main [^>]*><h1>Loans<\/h1><\/main>/);
    expect(html).toMatch(/trope-shell__actions"[^>]*><div slot="actions"[^>]*><button>Sign out/);
    expect(html).toContain('<a href="/loans" aria-current="page">');
    expect(html).not.toContain('<a href="/items" aria-current="page">');
  });

  it("is the same every time, with different ids for different tropes", () => {
    const draw = (attributes?: Record<string, string>) => renderTrope("trope-table", { config: table, items }, { attributes });
    expect(draw()).toBe(draw());
    expect(draw({ id: "mine", class: "wide" })).toMatch(/^<trope-table id="mine" class="wide">.*id="trope-table-mine-caption"/);
  });

  it("uses the locale for dates and numbers, only for that drawing", () => {
    const draw = (locale?: string) => renderTrope("trope-detail", { config: detail, item: items[0] }, { locale });
    const before = draw();
    expect(draw("de")).toContain("1.234,5");
    expect(draw("de")).toContain("05.01.2026");
    expect(draw()).toBe(before);
  });

  it("lets a field's `render` build elements and set HTML", () => {
    const config = defineDetail({
      name: { singular: "item" },
      id: "id",
      title: "name",
      fields: [
        { key: "id" },
        { key: "name" },
        {
          key: "notes",
          render() {
            const template = document.createElement("template");
            template.innerHTML = "<b>bold</b>";
            const box = document.createElement("div");
            box.dataset.mood = "good";
            box.style.marginTop = "1px";
            box.classList.add("x");
            box.append(template.content.cloneNode(true), "!");
            return box;
          },
        },
      ],
    });
    expect(renderTrope("trope-detail", { config, item: items[0] })).toContain('<div data-mood="good" style="margin-top:1px" class="x"><b>bold</b>!</div>');
  });
});

describe("what a server can't do", () => {
  it("says so instead of guessing", () => {
    expect(() => renderTrope("trope-table", { config: { ...table, items: () => items } })).toThrow("Ask for the items first");
    expect(() => renderTrope("trope-shell", { config: shell } as never)).toThrow("needs `current`");
    expect(() => withBrowser(() => renderTrope("trope-table", { config: table, items }))).toThrow("this is for servers");
  });

  it("cleans up after a config that throws", () => {
    const config = defineDetail({ name: { singular: "item" }, id: "id", title: "name", fields: [{ key: "id" }, { key: "name", render: () => document.querySelector("p")! }] });
    expect(() => renderTrope("trope-detail", { config, item: items[0] })).toThrow();
    expect(typeof document).toBe("undefined");
  });
});
