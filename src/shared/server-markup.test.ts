import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defineForm, defineFormElement } from "../form";
import { defineShell, defineShellElement } from "../shell";
import { defineTable, defineTableElement, type TropeTableElement } from "../table";
import type { RenderOptions, ServerProps, ShellHtml, TropeTag } from "../server";

defineFormElement();
defineTableElement();
defineShellElement();

const items = [{ id: "a", name: "Kettle" }, { id: "b", name: "Drill" }];
const table = () => defineTable({ name: { singular: "item" }, id: "id", fields: [{ key: "id" }, { key: "name" }], search: ["name"], rowHref: (id) => `/items/${id}` });

/** The server refuses to draw where there's a document, so hide this one meanwhile. */
async function serve<Tag extends TropeTag>(tag: Tag, props: ServerProps[Tag] & ShellHtml, options?: RenderOptions) {
  const { renderTrope } = await import("../server");
  vi.stubGlobal("document", undefined);
  const html = renderTrope(tag, props, options);
  vi.unstubAllGlobals();
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElementTagNameMap[Tag];
}
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!;

beforeEach(() => void (document.body.innerHTML = ""));
afterEach(() => void vi.unstubAllGlobals());

describe("taking over a server's markup", () => {
  it("draws once over it", async () => {
    const element = await serve("trope-table", { config: table(), items });
    element.items = items;
    expect($("[data-trope-server]")).not.toBeNull();
    element.config = table();
    expect($("[data-trope-server]")).toBeNull();
    expect(document.querySelectorAll("table")).toHaveLength(1);
  });

  it("keeps the server's rows until there are items, whichever is set first", async () => {
    const element = await serve("trope-table", { config: table(), items });
    element.config = table();
    expect($("tbody").textContent).toBe("KettleDrill");
    expect(element.controller).toBeUndefined();
    element.items = [items[0]!];
    expect($("tbody").textContent).toBe("Kettle");
  });

  it("shows an error when loading fails", async () => {
    const element = await serve("trope-table", { config: table(), items });
    element.config = table();
    element.error = "Offline";
    expect($("[role=alert]").textContent).toBe("Offline");
  });

  it("keeps what was typed, and focus with its selection", async () => {
    const element = await serve("trope-table", { config: table(), items });
    const before = $<HTMLInputElement>("input[type=search]");
    before.focus();
    before.value = "dri";
    before.setSelectionRange(1, 2);
    element.items = items;
    element.config = table();
    const now = $<HTMLInputElement>("input[type=search]");
    expect(now).not.toBe(before);
    expect([now.value, now.selectionStart, now.selectionEnd]).toEqual(["dri", 1, 2]);
    expect(document.activeElement).toBe(now);
    expect($("tbody").textContent).toBe("Drill");
  });

  it("keeps focus on a row's link, but not on one that's now another row's", async () => {
    let element: TropeTableElement = await serve("trope-table", { config: table(), items });
    $("tbody a[href='/items/b']").focus();
    element.items = items;
    element.config = table();
    expect((document.activeElement as HTMLAnchorElement).getAttribute("href")).toBe("/items/b");

    element = await serve("trope-table", { config: table(), items });
    $("tbody a[href='/items/b']").focus();
    element.items = [items[1]!, items[0]!];
    element.config = table();
    expect(document.activeElement).toBe(document.body);
  });

  it("gives a form its early answers, as changes", async () => {
    const config = () =>
      defineForm({
        name: "c",
        fields: [
          { type: "text", name: "name", label: "Name" },
          { type: "radio", name: "size", label: "Size", options: ["s", "m"] },
          { type: "select", name: "topic", label: "Topic", options: ["x", "y"] },
          { type: "checkbox", name: "agree", label: "Agree" },
          { type: "text", name: "same", label: "Same" },
        ],
        initialValues: { size: "s", same: "as it was" },
        onSubmit() {},
      });
    const element = await serve("trope-form", { config: config() });
    $<HTMLInputElement>("[name=name]").value = "Wedge";
    $<HTMLInputElement>("[name=size][value=m]").checked = true;
    $<HTMLSelectElement>("[name=topic]").value = "y";
    $<HTMLInputElement>("[name=agree]").checked = true;
    element.config = config();
    expect(element.controller!.output()).toEqual({ name: "Wedge", size: "m", topic: "y", agree: true, same: "as it was" });
    expect(element.unsaved).toBe(true);
  });

  it("changes nothing in an untouched form", async () => {
    const config = defineForm({ name: "c", fields: [{ type: "select", name: "t", label: "T", options: ["x"] }, { type: "text", name: "n", label: "N" }], initialValues: { n: "1" }, onSubmit() {} });
    const element = await serve("trope-form", { config });
    element.config = config;
    expect(element.unsaved).toBe(false);
  });
});

describe("a shell's server markup", () => {
  const config = defineShell({ brand: { label: "Site", href: "/" }, nav: [{ label: "A", href: "/a" }], sidebar: [{ label: "More", links: [{ label: "B", href: "/b" }] }] });
  const shell = () => serve("trope-shell", { config, current: "/a", children: "<h1>Page</h1><input>", actions: "<button>Out</button>" });

  it("moves the page's own nodes into the new drawing, keeping focus and closed sections", async () => {
    const element = await shell();
    const [h1, input, button] = [$("h1"), $("input"), $("button:not([class])")];
    input.focus();
    $<HTMLDetailsElement>("details").open = false;
    element.current = "/a";
    element.config = config;
    expect(document.querySelectorAll("main, header")).toHaveLength(2);
    expect($("[data-trope-server]")).toBeNull();
    expect([...$("main").children]).toEqual([h1, input]);
    expect($(".trope-shell__actions").contains(button)).toBe(true);
    expect(document.activeElement).toBe(input);
    expect($<HTMLDetailsElement>("details").open).toBe(false);
  });

  it("shows a framework only the page's children, with the header still on screen", async () => {
    const element = await shell();
    const walked: Node[] = [];
    for (let node: Node | null = element.firstChild; node; node = node.nextSibling) walked.push(node);
    expect(walked).toEqual([$("[slot=actions]"), $("h1"), $("input")]);
    expect($("header")).not.toBeNull();
    element.config = config;
    expect(element.firstChild).toBe($(".trope-shell"));
    expect($("[slot=actions]").nextSibling).toBeNull();
  });

  it("carries out a framework's changes before there's a config", async () => {
    const element = await shell();
    const banner = document.createElement("p");
    element.insertBefore(banner, $("h1"));
    element.removeChild($("input"));
    expect([...$("main").children]).toEqual([banner, $("h1")]);
    element.config = config;
    expect([...$("main").children]).toEqual([banner, $("h1")]);
  });

  it("survives being moved", async () => {
    const element = await shell();
    const box = document.body.appendChild(document.createElement("div"));
    box.append(element);
    expect($("header")).not.toBeNull();
    element.config = config;
    expect(document.querySelectorAll("header")).toHaveLength(1);
  });

  it("leaves a form inside alone when the shell draws after it, or again", async () => {
    const form = defineForm({ name: "c", fields: [{ type: "text", name: "name", label: "Name" }], onSubmit() {} });
    const element = await shell();
    const inside = element.insertBefore(document.createElement("trope-form"), $("input"));
    inside.config = form;
    const { controller } = inside;
    controller!.setValue("name", "Wedge");
    element.config = config;
    element.config = { ...config };
    expect(inside.controller).toBe(controller);
    expect($<HTMLInputElement>("main [name=name]").value).toBe("Wedge");
    element.remove();
    expect(inside.childElementCount).toBe(0);
  });
});
