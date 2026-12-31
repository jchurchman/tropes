import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { defineShell, defineShellElement, llmsTxt, samePath, type TropeShellElement } from ".";

const config = defineShell({
  brand: { label: "Adjunct Brewing", href: "/" },
  description: "Joe's projects and writing.",
  nav: [
    { label: "Projects", href: "/projects", description: "Everything I've built." },
    { label: "About", href: "/about" },
  ],
  sidebar: [{ label: "Guides", links: [{ label: "Setup", href: "/guides/setup" }] }],
  footer: { note: "Made with tropes." },
});

describe("samePath", () => {
  it("ignores trailing slashes, index.html, query and hash", () => {
    expect(samePath("/projects/", "https://x.dev/projects?a=1#b")).toBe(true);
    expect(samePath("/", "https://x.dev/index.html")).toBe(true);
    expect(samePath("/about", "https://x.dev/projects")).toBe(false);
    expect(samePath("https://other.dev/projects", "https://x.dev/projects")).toBe(false);
  });
});

describe("<trope-shell>", () => {
  beforeAll(() => defineShellElement());
  afterEach(() => {
    document.body.replaceChildren();
    history.replaceState(null, "", "/");
  });

  function mount(url = "/projects") {
    history.replaceState(null, "", url);
    const el = document.createElement("trope-shell") as TropeShellElement;
    el.innerHTML = "<h1>Hello</h1><p>Page content</p>";
    document.body.append(el);
    el.config = config;
    return el;
  }

  it("wraps the page content in main, with a skip link to it", () => {
    const el = mount();
    const main = el.querySelector("main")!;
    expect(main.querySelector("h1")?.textContent).toBe("Hello");
    expect(el.querySelector<HTMLAnchorElement>(".trope-shell__skip")?.getAttribute("href")).toBe(`#${main.id}`);
    expect(el.firstElementChild?.firstElementChild).toBe(el.querySelector(".trope-shell__skip"));
  });

  it("passes a link's own attributes on, and leaves new tabs and downloads to the browser", () => {
    const went: string[] = [];
    const el = document.createElement("trope-shell") as TropeShellElement;
    el.config = {
      ...config,
      nav: [
        { label: "Chat", href: "/chat", target: "_blank", rel: "noopener" },
        { label: "Price list", href: "/prices.csv", download: "prices.csv" },
        { label: "About", href: "/about", target: "_self" },
      ],
      onNavigate: (href) => went.push(href),
    };
    document.body.append(el);
    const links = [...el.querySelectorAll<HTMLAnchorElement>(".trope-shell__nav-list a")];
    expect(links[0]).toMatchObject({ target: "_blank", rel: "noopener" });
    expect(links[1]!.getAttribute("download")).toBe("prices.csv");
    el.addEventListener("click", (event) => event.preventDefault());
    for (const link of links) link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    expect(went).toEqual(["/about"]);
  });

  it("labels the three navs and marks the current page everywhere it appears", () => {
    const el = mount();
    const labels = [...el.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label"));
    expect(labels).toEqual(["Main", "Sections", "Footer"]);
    const current = [...el.querySelectorAll("[aria-current=page]")].map((a) => a.closest("nav")?.getAttribute("aria-label"));
    expect(current).toEqual(["Main", "Footer"]);
  });

  const marked = (el: HTMLElement) =>
    [...el.querySelectorAll(".trope-shell__nav-list a, .trope-shell__sections a")]
      .filter((a) => a.hasAttribute("aria-current"))
      .map((a) => `${a.textContent}=${a.getAttribute("aria-current")}`);

  it("marks the page the app says is current, and follows it without a refresh", () => {
    const el = mount("/about");
    el.current = "/projects";
    expect(marked(el)).toEqual(["Projects=page"]);
    el.current = "/guides/setup";
    expect(marked(el)).toEqual(["Setup=page"]);
    expect("refresh" in el).toBe(false);
  });

  it("reads the address only until the app sets current, and never listens to it", () => {
    const el = mount("/about");
    expect(marked(el)).toEqual(["About=page"]);
    el.current = "/projects";
    history.pushState(null, "", "/about");
    dispatchEvent(new PopStateEvent("popstate"));
    expect(marked(el)).toEqual(["Projects=page"]);
  });

  it("keeps current when the config is set again", () => {
    const el = mount("/about");
    el.current = "/projects";
    el.config = { ...config };
    expect(marked(el)).toEqual(["Projects=page"]);
  });

  it("marks a link's section with aria-current=true through its own `active`", () => {
    const el = mount();
    el.config = {
      ...config,
      nav: [
        { label: "Projects", href: "/projects", active: (current) => new URL(current, location.href).pathname.startsWith("/projects/") },
        { label: "About", href: "/about" },
      ],
    };
    el.current = "/projects/tropes";
    expect(marked(el)).toEqual(["Projects=true"]);
    el.current = "/projects";
    expect(marked(el)).toEqual(["Projects=page"]); // the exact page wins
    el.current = "/about";
    expect(marked(el)).toEqual(["About=page"]);
  });

  it("gives isCurrent the current page", () => {
    const el = mount();
    el.config = { ...config, isCurrent: (href, current) => href === "/about" && current === "x" };
    el.current = "x";
    expect(marked(el)).toEqual(["About=page"]);
  });

  it("toggles the menu and closes it on Escape, returning focus", () => {
    const el = mount();
    const menu = el.querySelector<HTMLButtonElement>(".trope-shell__menu")!;
    expect(document.getElementById(menu.getAttribute("aria-controls")!)?.tagName).toBe("UL");
    menu.click();
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    expect(el.querySelector("header")?.dataset.menu).toBe("open");
    el.querySelector(".trope-shell__nav-list a")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(menu);
  });

  it("gives the content back when the config changes", () => {
    const el = mount();
    el.config = { ...config, sidebar: undefined };
    expect(el.querySelectorAll("main h1")).toHaveLength(1);
    expect(el.querySelector("aside")).toBeNull();
    el.remove();
    expect(el.children[0]?.tagName).toBe("H1");
  });

  describe("header actions", () => {
    function mountWithActions(html = `<h1>Hello</h1><div slot="actions"><button id="out">Sign out</button></div><p>Page</p>`) {
      const el = document.createElement("trope-shell") as TropeShellElement;
      el.innerHTML = html;
      document.body.append(el);
      return el;
    }
    const names = (nodes: Iterable<Element>) => [...nodes].map((n) => n.textContent);

    it("moves slot=actions children into the header, after the nav, and the rest into main", () => {
      const el = mountWithActions();
      const button = el.querySelector("#out")!;
      el.config = config;
      const header = el.querySelector("header")!;
      expect([...header.children].map((c) => c.className)).toEqual(["trope-shell__brand", "trope-shell__nav", "trope-shell__actions"]);
      expect(header.querySelector(".trope-shell__actions button")).toBe(button);
      expect(names(el.querySelector("main")!.children)).toEqual(["Hello", "Page"]);
    });

    it("keeps several in order, and leaves a slot attribute deeper in the page alone", () => {
      const el = mountWithActions(`<a slot="actions" href="/new">New</a><section><b slot="actions">Deep</b></section><button slot="actions">Out</button>`);
      el.config = config;
      expect(names(el.querySelector(".trope-shell__actions")!.children)).toEqual(["New", "Out"]);
      expect(el.querySelector("main section b")).not.toBeNull();
    });

    it("hides the actions bar without actions", () => {
      expect(mount().querySelector<HTMLElement>(".trope-shell__actions")!.hidden).toBe(true);
    });

    it("keeps them through a new config, with the page's own changes, and gives them back on removal", () => {
      const el = mountWithActions();
      const group = el.querySelector("[slot=actions]")!;
      el.config = config;
      group.append("!");
      el.config = { ...config, sidebar: undefined };
      expect(el.querySelectorAll(".trope-shell__actions")).toHaveLength(1);
      expect(el.querySelector(".trope-shell__actions")!.firstElementChild).toBe(group);
      expect(group.textContent).toBe("Sign out!");
      el.remove();
      expect(group.parentNode).toBe(el);
      expect(names(el.children)).toEqual(["Hello", "Sign out!", "Page"]);
    });

    it("doesn't bring back an action the page removed", () => {
      const el = mountWithActions();
      el.config = config;
      el.querySelector("[slot=actions]")!.remove();
      el.config = { ...config };
      expect(el.querySelector("#out")).toBeNull();
    });
  });
});

describe("children that come and go, as a framework adds and removes them", () => {
  beforeAll(() => defineShellElement());
  afterEach(() => document.body.replaceChildren());

  const make = (tag: string, text: string, slot?: string) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (slot) node.slot = slot;
    return node;
  };
  function mount(...children: Node[]) {
    const el = document.createElement("trope-shell") as TropeShellElement;
    for (const child of children) el.appendChild(child);
    el.config = config;
    document.body.append(el);
    return el;
  }
  const inMain = (el: Element) => [...el.querySelector("main")!.childNodes].map((n) => n.textContent);
  const inHeader = (el: Element) => [...el.querySelectorAll(".trope-shell__actions > *")].map((n) => n.textContent);

  it("removes a child from where the shell put it", () => {
    const [banner, page, out] = [make("p", "banner"), make("p", "page"), make("button", "out", "actions")];
    const el = mount(banner, page, out);
    expect(el.removeChild(banner)).toBe(banner);
    expect(inMain(el)).toEqual(["page"]);
    el.removeChild(out);
    expect(inHeader(el)).toEqual([]);
    expect(el.querySelector<HTMLElement>(".trope-shell__actions")?.hidden ?? true).toBe(true);
    expect(() => el.removeChild(banner)).toThrow();
  });

  it("puts new children in main or the header, in the order they have in the shell", () => {
    const [page, out, last] = [make("p", "page"), make("button", "out", "actions"), make("p", "last")];
    const el = mount(page, out, last);
    el.insertBefore(make("p", "banner"), page);
    el.insertBefore(make("p", "middle"), out); // before an action: still between page and last
    el.insertBefore(make("button", "new", "actions"), page);
    el.appendChild(make("p", "end"));
    el.appendChild(document.createTextNode("text"));
    expect(inMain(el)).toEqual(["banner", "page", "middle", "last", "end", "text"]);
    expect(inHeader(el)).toEqual(["new", "out"]);
    el.insertBefore(last, page); // moves it
    expect(inMain(el)).toEqual(["banner", "last", "page", "middle", "end", "text"]);
  });

  it("swaps one page for another, and shows header actions that arrive later", () => {
    const items = make("section", "items");
    const el = mount(items);
    const loans = make("section", "loans");
    expect(el.replaceChild(loans, items)).toBe(items);
    expect(inMain(el)).toEqual(["loans"]);
    el.appendChild(make("button", "out", "actions"));
    expect(inHeader(el)).toEqual(["out"]);
    expect(el.querySelector<HTMLElement>(".trope-shell__actions")!.hidden).toBe(false);
  });

  it("takes a fragment, and children added next to one the framework found in main itself", () => {
    const page = make("p", "page");
    const el = mount(page);
    const fragment = document.createDocumentFragment();
    fragment.append(make("p", "a"), make("p", "b"));
    el.insertBefore(fragment, page);
    expect(inMain(el)).toEqual(["a", "b", "page"]);
    // Vue asks a node for its parent, which is main, rather than using the shell.
    const direct = make("p", "direct");
    page.parentNode!.insertBefore(direct, page);
    el.insertBefore(make("p", "c"), direct);
    page.parentNode!.removeChild(page);
    el.appendChild(make("p", "z"));
    expect(inMain(el)).toEqual(["a", "b", "c", "direct", "z"]);
  });

  it("keeps the order through a new config, and hands everything back on removal", () => {
    const [page, out, last] = [make("p", "page"), make("button", "out", "actions"), make("p", "last")];
    const el = mount(page, out, last);
    el.config = { ...config };
    el.insertBefore(make("p", "middle"), out);
    expect(inMain(el)).toEqual(["page", "middle", "last"]);
    el.remove();
    el.removeChild(page);
    expect([...el.children].map((n) => n.textContent)).toEqual(["middle", "out", "last"]);
  });
});

describe("llmsTxt", () => {
  it("lists every nav link once, with absolute URLs", () => {
    expect(llmsTxt(config, "https://adjunct.example/")).toBe(
      [
        "# Adjunct Brewing",
        "",
        "> Joe's projects and writing.",
        "",
        "## Pages",
        "",
        "- [Projects](https://adjunct.example/projects): Everything I've built.",
        "- [About](https://adjunct.example/about)",
        "",
        "## Guides",
        "",
        "- [Setup](https://adjunct.example/guides/setup)",
        "",
      ].join("\n"),
    );
  });
});
