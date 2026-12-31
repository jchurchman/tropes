import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineBoard, defineBoardElement } from "../board";
import { defineListDetail, defineListDetailElement } from "../list-detail";
import { defineShell, defineShellElement } from "../shell";
import { defineTable, defineTableElement } from "../table";

// Every trope that draws links hands plain clicks to the app's router the same way.

const collection = {
  name: { singular: "task" },
  id: "id",
  fields: [{ key: "id" }, { key: "name" }, { key: "status" }],
};
const items = [{ id: "1", name: "Alpha", status: "todo" }];
type OnNavigate = (href: string) => void;

function mount(tag: string, config: object, props: object = {}) {
  const el = Object.assign(document.createElement(tag), { config, ...props });
  document.body.append(el);
  return el;
}
const href = (id: string) => `/tasks/${id}`;
const board = { columns: [{ id: "todo", label: "To do" }], title: "Tasks", board: { column: "status", title: "name" } };
const shell = (onNavigate?: OnNavigate) =>
  mount(
    "trope-shell",
    defineShell({
      brand: { label: "Tasks", href: "/" },
      nav: [{ label: "All", href: "/tasks/1" }, { label: "Code", href: "https://github.com/x/y" }, { label: "Mail", href: "mailto:a@example.com" }],
      onNavigate,
    }),
  );

const tropes: [string, string, (onNavigate?: OnNavigate) => HTMLElement][] = [
  ["table", "th a", (onNavigate) => mount("trope-table", defineTable({ ...collection, columns: ["name"], rowHref: href, onNavigate }), { items })],
  ["board", ".trope-board__card a", (onNavigate) => mount("trope-board", defineBoard({ ...collection, ...board, cardHref: href, onMove: () => {}, onNavigate }), { items })],
  ["list-detail", ".trope-ld__row", (onNavigate) => mount("trope-list-detail", defineListDetail({ ...collection, list: { title: "name" }, itemHref: (id) => (id ? href(id) : "/tasks"), onNavigate }), { items })],
  ["shell", ".trope-shell__nav-list a", shell],
];

/** Click, and report whether the browser would still follow the link. */
function click(link: Element, init: MouseEventInit = {}): boolean {
  let followed = true;
  const stop = (event: Event) => {
    followed = !event.defaultPrevented;
    event.preventDefault();
  };
  addEventListener("click", stop, { once: true });
  link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, composed: true, button: 0, ...init }));
  return followed;
}

beforeAll(() => {
  defineTableElement();
  defineBoardElement();
  defineListDetailElement();
  defineShellElement();
});
afterEach(() => document.body.replaceChildren());

describe.each(tropes)("%s links", (_name, selector, make) => {
  it("give a plain click to onNavigate, with the href as the app wrote it", () => {
    const onNavigate = vi.fn();
    const link = make(onNavigate).querySelector(selector)!;
    expect(link.getAttribute("href")).toBe("/tasks/1");
    expect(click(link)).toBe(false);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith("/tasks/1");
  });

  it("leave modified clicks to the browser", () => {
    const onNavigate = vi.fn();
    const link = make(onNavigate).querySelector(selector)!;
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      expect(click(link, init)).toBe(true);
    }
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it("are ordinary links without onNavigate, and never touch the URL themselves", () => {
    const push = vi.spyOn(history, "pushState");
    expect(click(make().querySelector(selector)!)).toBe(true);
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });
});

describe("shell links elsewhere", () => {
  it("leaves other sites, mailto: and the skip link to the browser", () => {
    const onNavigate = vi.fn();
    const el = shell(onNavigate);
    const [, code, mail] = el.querySelectorAll(".trope-shell__nav-list a");
    for (const link of [code!, mail!, el.querySelector(".trope-shell__skip")!]) expect(click(link)).toBe(true);
    expect(onNavigate).not.toHaveBeenCalled();
    click(el.querySelector(".trope-shell__brand")!);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith("/");
  });
});

describe("rowHref and cardHref", () => {
  it("get the item too, for a link to something else it names", () => {
    const loans = [{ id: "1", name: "Drill", status: "todo", itemId: "42" }];
    type Loan = (typeof loans)[number];
    const link = (id: string, loan: Loan) => `/items/${loan.itemId}?loan=${id}`;
    const table = mount("trope-table", defineTable<Loan>({ name: { singular: "loan" }, id: "id", fields: [{ key: "id" }, { key: "name" }], rowHref: link }), { items: loans });
    const cards = mount("trope-board", defineBoard<Loan>({ name: { singular: "loan" }, id: "id", fields: [{ key: "id" }, { key: "name" }, { key: "status" }], columns: [{ id: "todo", label: "To do" }], title: "Loans", board: { column: "status", title: "name" }, cardHref: link, onMove: () => {} }), { items: loans });
    for (const el of [table, cards]) expect(el.querySelector("a")!.getAttribute("href")).toBe("/items/42?loan=1");
  });
});
