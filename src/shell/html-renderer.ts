import { el } from "../shared/dom";
import { instanceId } from "../shared/drawing";
import { routedLink } from "../shared/link";
import { footerGroups, resolveLabels, samePath, type NavLink, type ShellConfig } from "./config";

export interface ShellRenderer {
  /**
   * Draw the page chrome around `content` (the nodes the page put inside the element), which
   * ends up in <main>, marking the links to `current`. `actions` are the page's own elements for the
   * header (slot="actions"), to place as they are. Returns the elements that hold them, `main` and
   * `actions`, where the shell puts children that come later (it hides `actions` while empty);
   * setCurrent, which re-marks the links; and unmount, which removes the chrome and hands the content
   * and actions back to the host.
   */
  mount(
    host: HTMLElement,
    config: ShellConfig,
    content: Node[],
    current: string,
    actions: Node[],
  ): MountedShell;
}

export interface MountedShell {
  main: HTMLElement;
  actions: HTMLElement;
  setCurrent(current: string): void;
  unmount(): void;
}

/**
 * Skip link, <header> with brand, primary <nav> (plus a menu button for small screens) and the page's actions,
 * optional <aside> with grouped section nav, <main>, and a <footer> with link groups. The
 * current page gets aria-current="page", and a link whose section is current gets "true". Layout and the small-screen breakpoint are left to
 * CSS: the header carries data-menu="open" while the menu is expanded.
 */
export const htmlRenderer: ShellRenderer = {
  mount(host, config, content, current, actions) {
    const id = instanceId("trope-shell");
    const labels = resolveLabels(config);
    const isCurrent = config.isCurrent ?? samePath;
    const links: [HTMLAnchorElement, NavLink][] = [];

    const link = (navLink: NavLink) => {
      const { label, description: _, active: __, ...attributes } = navLink;
      const a = routedLink(attributes, config.onNavigate, label);
      links.push([a, navLink]);
      return a;
    };
    const list = (items: NavLink[], props: Partial<HTMLUListElement> = {}) =>
      el("ul", props, ...items.map((item) => el("li", {}, link(item))));

    const main = el("main", { id: `${id}-main`, className: "trope-shell__main", tabIndex: -1 }, ...content);
    const skip = el("a", { className: "trope-shell__skip", href: `#${main.id}` }, labels.skip);

    // --- header ---
    const brand = routedLink({ className: "trope-shell__brand", href: config.brand.href }, config.onNavigate);
    if (config.brand.logo) brand.append(el("img", { src: config.brand.logo, alt: "" }));
    brand.append(config.brand.label);

    const navList = list(config.nav, { id: `${id}-nav`, className: "trope-shell__nav-list" });
    const menu = el("button", { type: "button", className: "trope-shell__menu" }, labels.menu);
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-controls", navList.id);
    const primary = el("nav", { className: "trope-shell__nav" }, menu, navList);
    primary.setAttribute("aria-label", labels.primaryNav);
    const header = el("header", { className: "trope-shell__header" }, brand, primary);
    // Outside the nav, so they stay in view while the small-screen menu is closed.
    const actionBar = el("div", { className: "trope-shell__actions" }, ...actions);
    header.append(actionBar);

    const setMenu = (open: boolean) => {
      menu.setAttribute("aria-expanded", String(open));
      if (open) header.dataset.menu = "open";
      else delete header.dataset.menu;
    };
    menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
    primary.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menu.focus();
      }
    });
    navList.addEventListener("click", (event) => {
      if ((event.target as Element).closest("a")) setMenu(false);
    });

    // --- body: optional sidebar + main ---
    const body = el("div", { className: "trope-shell__body" });
    if (config.sidebar?.length) {
      const sections = el("nav", { className: "trope-shell__sections" });
      sections.setAttribute("aria-label", labels.sectionNav);
      for (const group of config.sidebar) {
        sections.append(
          el("details", { open: true }, el("summary", {}, group.label), list(group.links)),
        );
      }
      body.append(el("aside", { className: "trope-shell__sidebar" }, sections));
    }
    body.append(main);

    // --- footer ---
    const footerNav = el("nav", { className: "trope-shell__footer-nav" });
    footerNav.setAttribute("aria-label", labels.footerNav);
    for (const group of footerGroups(config)) {
      footerNav.append(el("section", {}, el("h2", {}, group.label), list(group.links)));
    }
    const footer = el("footer", { className: "trope-shell__footer" }, footerNav);
    if (config.footer?.note) footer.append(el("p", { className: "trope-shell__note" }, config.footer.note));

    const root = el("div", { className: "trope-shell" }, skip, header, body, footer);
    if (config.sidebar?.length) root.dataset.sidebar = "";

    function setCurrent(current: string) {
      for (const [a, { href, active }] of links) {
        const state = isCurrent(href, current) ? "page" : active?.(current) ? "true" : undefined;
        if (state) a.setAttribute("aria-current", state);
        else a.removeAttribute("aria-current");
      }
    }

    setCurrent(current);
    host.append(root);

    return {
      main,
      actions: actionBar,
      setCurrent,
      unmount() {
        host.append(...actionBar.childNodes, ...main.childNodes);
        root.remove();
      },
    };
  },
};
