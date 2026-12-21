# Shell

`tropes/shell` · `<trope-shell>`

The page chrome around your content: a skip link, a header with brand and navigation (plus a
menu button for small screens), an optional sidebar of section links, and a footer. All of it
comes from one list of links, and the same list produces an `llms.txt` for agents.

**Use it** for the header/nav/footer wiring every site repeats.
**Skip it** if your framework's layout already owns the page chrome.

## Quick start

```ts
import { defineShell, defineShellElement } from "tropes/shell";

defineShellElement(); // registers <trope-shell>

document.querySelector("trope-shell").config = defineShell({
  brand: { label: "Adjunct Brewing", href: "/" },
  description: "Projects and writing.",
  nav: [
    { label: "Projects", href: "/projects", description: "Everything I've built." },
    { label: "About", href: "/about" },
  ],
  sidebar: [{ label: "Guides", links: [{ label: "Setup", href: "/guides/setup" }] }],
  footer: { note: "© 2026" },
});
```

```html
<trope-shell>
  <h1>Projects</h1>
  <p>Your page content goes here. It ends up inside <main>.</p>
</trope-shell>
```

## Options

| Option | |
|---|---|
| `brand` | `{ label, href, logo? }`, top left. The logo is decorative (`alt=""`); the label names the link. |
| `description` | A sentence or two, used in `llms.txt`. |
| `nav` | `{ label, href, description? }[]`, the primary navigation. |
| `sidebar` | `{ label, links }[]`. Omit for no sidebar. |
| `footer.groups` | `{ label, links }[]`. Default: one group, headed by the brand, holding `nav`. |
| `footer.note` | A line under the footer links. |
| `isCurrent` | `(href) => boolean`. Default: same path as the page, ignoring query, hash, a trailing slash and `index.html`. |
| `onNavigate` | `(href) => void`. Called on a plain click on a link within your site; pass it to your router ([Navigation](navigation.md)). Without it the browser follows the link. |
| `labels` | Skip link, menu button and the three nav names. |

**Client-side routing:** pass `onNavigate`, and call `shell.refresh()` after your app navigates
to re-mark the current page. It's re-marked on back/forward by itself.

**Your content:** whatever is inside `<trope-shell>` moves into `<main>`. If the element is
removed, or given a new config, the content is handed back first.

## Styling hooks

Layout and the small-screen breakpoint are yours: tropes only reports state.

| Selector | What |
|---|---|
| `.trope-shell` | the root; has `data-sidebar` when there's a sidebar |
| `.trope-shell__skip` | the skip link (hide it until focused) |
| `.trope-shell__header`, `[data-menu="open"]` | the header, and its state while the menu is open |
| `.trope-shell__brand` | the brand link |
| `.trope-shell__nav`, `.trope-shell__nav-list` | the primary `<nav>` and its `<ul>` |
| `.trope-shell__menu` | the menu button; show it at your breakpoint |
| `.trope-shell__body` | wraps the sidebar and main |
| `.trope-shell__sidebar`, `.trope-shell__sections` | the `<aside>` and its `<nav>` |
| `.trope-shell__main` | `<main>` |
| `.trope-shell__footer`, `__footer-nav`, `__note` | footer parts |
| `a[aria-current="page"]` | links to the current page |

A typical small-screen rule:

```css
@media (max-width: 40rem) {
  .trope-shell__menu { display: inline-block; }
  .trope-shell__nav-list { display: none; }
  .trope-shell__header[data-menu="open"] .trope-shell__nav-list { display: flex; }
}
```

## Accessibility

- A skip link jumps to `<main>`, which can take focus.
- Three `<nav>`s with distinct labels (Main, Sections, Footer), so screen readers can tell them
  apart.
- Every link to the current page gets `aria-current="page"`, in every nav it appears in.
- The menu button has `aria-expanded` and `aria-controls`. Escape closes the menu and returns
  focus to the button; following a link closes it.
- Sidebar groups are native `<details>`, collapsible without script.

## Agent surface

```ts
import { llmsTxt } from "tropes/shell";
const text = llmsTxt(config, "https://adjunct.example/"); // serve at /llms.txt
```

An [llms.txt](https://llmstxt.org) file: the brand as an H1, the description as a blockquote,
then one section per nav group, with absolute URLs and each link's `description`. A link
listed in an earlier section isn't repeated.

## Not in v1

Dropdown submenus, sticky or hide-on-scroll headers (use CSS), theme toggles.

## Reference

[reference/shell](reference/shell.md). Custom rendering: [Writing a renderer](renderers.md).
