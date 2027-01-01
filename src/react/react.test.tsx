import { act, createRef, StrictMode, useId, useState, type ReactNode } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineForm } from "../form";
import { defineShell } from "../shell";
import { defineTable, type TropeTableElement } from "../table";
import { TropeForm, TropeShell, TropeTable } from ".";

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

const items = [{ id: "a", name: "Kettle", value: 1234.5 }, { id: "b", name: "Drill", value: 2 }];
const table = defineTable({ name: { singular: "item" }, id: "id", fields: [{ key: "id" }, { key: "name" }, { key: "value", type: "number" }], search: ["name"] });
const nav = [{ label: "Items", href: "/items" }, { label: "Loans", href: "/loans" }];

let root: Root | undefined;
const problems: string[] = [];

/** Render as a server would, put the HTML in the page, then let React take it over. */
async function serveAndHydrate(page: () => ReactNode, between = () => {}) {
  const real = document;
  vi.stubGlobal("document", undefined);
  let html: string;
  try {
    html = renderToString(page());
  } finally {
    vi.stubGlobal("document", real);
  }
  document.body.innerHTML = `<div id="root">${html}</div>`;
  between();
  vi.spyOn(console, "error").mockImplementation((...args) => void problems.push(args.join(" ")));
  await act(async () => void (root = hydrateRoot(document.getElementById("root")!, page(), { onRecoverableError: (e) => problems.push(String(e)) })));
  return html;
}
const $ = <E extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<E>(selector)!;

afterEach(async () => {
  await act(async () => root?.unmount());
  vi.restoreAllMocks();
  expect(problems.splice(0)).toEqual([]);
});

describe("the React components", () => {
  it("draw on the server, then become live elements", async () => {
    const ref = createRef<TropeTableElement>();
    const html = await serveAndHydrate(() => <TropeTable ref={ref} className="wide" config={table} items={items} locale="de" />);
    expect(html).toMatch(/^<trope-table class="wide">.*Kettle.*1\.234,5/);
    expect(ref.current!.controller).toBeDefined();
    expect(document.querySelectorAll("table")).toHaveLength(1);
    $("thead button").click();
    expect($("tbody").textContent).toMatch(/^Drill/);
  });

  it("keep what was typed before React started", async () => {
    const config = defineForm({ name: "c", fields: [{ type: "text", name: "name", label: "Name" }], onSubmit() {} });
    await serveAndHydrate(() => <StrictMode><TropeForm config={config} /></StrictMode>, () => void ($<HTMLInputElement>("input").value = "Wedge"));
    expect($<HTMLInputElement>("input").value).toBe("Wedge");
  });

  it("keep it inside a shell too, which draws after them", async () => {
    const config = defineForm({ name: "c", fields: [{ type: "text", name: "name", label: "Name" }], onSubmit() {} });
    const shell = defineShell({ brand: { label: "Site", href: "/" }, nav });
    await serveAndHydrate(
      () => <TropeShell config={shell} current="/"><TropeForm config={config} /></TropeShell>,
      () => {
        $<HTMLInputElement>("input").value = "Wedge";
        $("input").focus();
      },
    );
    expect($<HTMLInputElement>("input").value).toBe("Wedge");
    expect(document.activeElement).toBe($("input"));
  });

  it("pass an element's own events to handlers", async () => {
    const heard = vi.fn();
    const config = defineForm({ name: "c", fields: [], onSubmit() {} });
    await serveAndHydrate(() => <TropeForm config={config} ontrope-form:success={heard} />);
    await act(async () => $("form").dispatchEvent(new Event("submit", { cancelable: true })));
    expect(heard).toHaveBeenCalledOnce();
  });

  it("set properties as they change, and only then", async () => {
    let set: (n: number) => void;
    const ref = createRef<TropeTableElement>();
    function Page() {
      const [n, setN] = useState(2);
      set = setN;
      return <TropeTable ref={ref} config={table} items={items.slice(0, n)} />;
    }
    await serveAndHydrate(() => <Page />);
    const { controller } = ref.current!;
    await act(async () => set(1));
    expect($("tbody").textContent).not.toContain("Drill");
    expect(ref.current!.controller).toBe(controller);
  });
});

describe("TropeShell", () => {
  const Id = ({ name }: { name: string }) => <output id={name}>{useId()}</output>;
  const shell = defineShell({ brand: { label: "Site", href: "/" }, nav });
  const withSidebar = defineShell({ ...shell, sidebar: [{ label: "More", links: nav }] });

  it.each([["plain", shell], ["with a sidebar", withSidebar]])("keeps the page's own elements and React's ids: %s", async (_, config) => {
    let heading: HTMLElement;
    const ids: Record<string, string> = {};
    const html = await serveAndHydrate(
      () => (
        <TropeShell config={config} current="/items" actions={<Id name="in-actions" />}>
          <h1>Page</h1>
          text
          <Id name="in-page" />
        </TropeShell>
      ),
      () => {
        heading = $("h1");
        for (const output of document.querySelectorAll("output")) ids[output.id] = output.textContent!;
      },
    );
    expect(html).toMatch(/<header.*<main[^>]*><h1>Page<\/h1>/);
    expect($("main h1")).toBe(heading!);
    expect(document.querySelectorAll("header")).toHaveLength(1);
    expect($("[data-trope-server]")).toBeNull();
    expect($(".trope-shell__actions #in-actions")).not.toBeNull();
    for (const output of document.querySelectorAll("output")) expect(output.textContent).toBe(ids[output.id]);
  });

  it("swaps pages afterwards, and marks the new one", async () => {
    let go: (path: string) => void;
    function Site() {
      const [path, setPath] = useState("/items");
      go = setPath;
      return (
        <TropeShell config={shell} current={path} actions={path === "/items" && <button>New</button>}>
          {path === "/items" ? <TropeTable config={table} items={items} /> : <h1>Loans</h1>}
        </TropeShell>
      );
    }
    await serveAndHydrate(() => <Site />);
    expect($("main table")).not.toBeNull();
    await act(async () => go("/loans"));
    expect($("main").textContent).toBe("Loans");
    expect($(".trope-shell__actions").textContent).toBe("");
    expect($("nav [aria-current=page]").textContent).toBe("Loans");
    await act(async () => go("/items"));
    expect($("main").textContent).toContain("Kettle");
  });
});
