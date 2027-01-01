export interface NavLink extends Partial<Pick<HTMLAnchorElement, "target" | "rel" | "download" | "hreflang">> {
  label: string;
  href: string;
  /** Explains the page to agents (used in llms.txt). */
  description?: string;
  /**
   * Whether this link's section is current, given the current page (the element's `current`): e.g.
   * "Batches" while a batch is open. It's then marked `aria-current="true"`. A link to the current page
   * itself is always marked `aria-current="page"`.
   */
  active?: (current: string) => boolean;
}

export interface NavGroup {
  label: string;
  links: NavLink[];
}

export interface ShellLabels {
  skip: string;
  menu: string;
  primaryNav: string;
  sectionNav: string;
  footerNav: string;
}

export interface ShellConfig {
  /** Site name and home link, top left. */
  brand: { label: string; href: string; logo?: string };
  /** One or two sentences about the site, for agents (llms.txt) and the footer. */
  description?: string;
  /** Primary navigation in the header. */
  nav: NavLink[];
  /** Grouped section navigation in a sidebar. Omit for no sidebar. */
  sidebar?: NavGroup[];
  /** Footer link groups. Default: one group holding the primary nav. */
  footer?: { groups?: NavGroup[]; note?: string };
  /**
   * Decide whether a link is the current page (the element's `current`). Default: the same path,
   * ignoring query, hash, a trailing slash and index.html.
   */
  isCurrent?: (href: string, current: string) => boolean;
  /**
   * Called with the href when someone clicks a link within your site; pass it to your router, then
   * set the element's `current`. Without it the browser follows the link. New-tab clicks and
   * links to other sites are always the browser's.
   */
  onNavigate?: (href: string) => void;
  labels?: Partial<ShellLabels>;
}

export function defineShell(config: ShellConfig): ShellConfig {
  return config;
}

export function resolveLabels(config: ShellConfig): ShellLabels {
  return {
    skip: "Skip to content",
    menu: "Menu",
    primaryNav: "Main",
    sectionNav: "Sections",
    footerNav: "Footer",
    ...config.labels,
  };
}

/** Same path (ignoring a trailing slash and index.html) as the page we're on. */
export function samePath(href: string, here: string = location.href): boolean {
  const normalize = (url: URL) => url.pathname.replace(/\/index\.html$/, "/").replace(/(.)\/$/, "$1");
  const current = new URL(here, globalThis.location?.href ?? "https://server.invalid");
  const target = new URL(href, current);
  return target.origin === current.origin && normalize(target) === normalize(current);
}

export function footerGroups(config: ShellConfig): NavGroup[] {
  return config.footer?.groups ?? [{ label: config.brand.label, links: config.nav }];
}
