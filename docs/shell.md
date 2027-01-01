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
| `nav` | `{ label, href, description?, active? }[]`, the primary navigation. See [Current links](#current-links) for `active`. Links also take HTML's `target`, `rel`, `download` and `hreflang`; `onNavigate` isn't called for downloads or other tabs. |
| `sidebar` | `{ label, links }[]`. Omit for no sidebar. |
| `footer.groups` | `{ label, links }[]`. Default: one group, headed by the brand, holding `nav`. |
| `footer.note` | A line under the footer links. |
| `isCurrent` | `(href, current) => boolean`. Default: same path as `current`, ignoring query, hash, a trailing slash and `index.html`. |
| `onNavigate` | `(href) => void`. Called on a plain click on a link within your site; pass it to your router ([Navigation](navigation.md)). Without it the browser follows the link. |
| `labels` | Skip link, menu button and the three nav names. |

## Header actions

Put buttons such as Sign out, New or a [command palette](command.md) trigger in the header by marking a
direct child of the shell with `slot="actions"`:

```html
<trope-shell>
  <div slot="actions">
    <button type="button" id="open-palette">Search <kbd>⌘K</kbd></button>
    <a href="/batches/new">New batch</a>
    <button type="button" id="sign-out">Sign out</button>
  </div>

  <h1>Batches</h1>
</trope-shell>
```

- **They're your elements.** The shell only moves them, so listeners keep working and you can change what's
  inside at any time. You can [add and remove them later](#your-content) too.
- **They come after the nav,** in the page and in tab order. They're outside the menu, so they stay in view
  while it's closed on small screens.
- **Links there are your own too:** they don't go through `onNavigate`, aren't marked as current and aren't
  in `llms.txt`. If you want those, use `nav`.
- **Sign out is a button, not a link.** Following a link shouldn't change anything.

## Current links

The shell marks links against its `current` property, the URL of the page you're on. If every link
loads a new page, you don't need to set it: it's the address when the shell was drawn. If your app
navigates without loading a page, set it every time, Back and Forward included. The shell never
watches the URL itself.

```ts
shell.config = defineShell({ /* … */ onNavigate: (href) => router.push(href) });
router.subscribe((url) => (shell.current = url));
```

A link to the current page gets `aria-current="page"`. A link whose section is current gets
`aria-current="true"` from its `active` function, which receives `current`, so "Batches" stays marked
while a batch is open:

```ts
{ label: "Batches", href: "/batches", active: (current) => new URL(current, "https://any.host").pathname.startsWith("/batches/") }
```

tropes is unstyled, but there's an opt-in stylesheet for these two states. It uses weight and an
underline, not color alone, and sits in a cascade layer so your own styles win:

```ts
import "tropes/shell/current.css";
```

## Your content

Whatever is inside `<trope-shell>` moves into `<main>`, apart from [header actions](#header-actions). If the
element is removed, or given a new config, it's all handed back first.

Children can come and go. `appendChild`, `insertBefore`, `removeChild` and `replaceChild` on the shell act on
`<main>` or the header, wherever the child belongs, and keep the order you gave them. Those are the methods
frameworks use, so this works, page changes included. If a server draws the page, use
[`TropeShell`](server.md#in-react) instead.

```tsx
<trope-shell config={config} current={pathname}>
  {canAdd && <a slot="actions" href="/new">New</a>}
  {offline && <OfflineBanner />}
  <Outlet />
</trope-shell>
```

Other methods, such as `append` and `innerHTML`, are the browser's own and don't know about `<main>`.

## Styling hooks

Layout and the small-screen breakpoint are yours: tropes only reports state.

| Selector | What |
|---|---|
| `.trope-shell` | the root; has `data-sidebar` when there's a sidebar |
| `.trope-shell__skip` | the skip link (hide it until focused) |
| `.trope-shell__header`, `[data-menu="open"]` | the header, and its state while the menu is open |
| `.trope-shell__brand` | the brand link |
| `.trope-shell__nav`, `.trope-shell__nav-list` | the primary `<nav>` and its `<ul>` |
| `.trope-shell__actions` | holds your `slot="actions"` elements; `hidden` while there are none |
| `.trope-shell__menu` | the menu button; show it at your breakpoint |
| `.trope-shell__body` | wraps the sidebar and main |
| `.trope-shell__sidebar`, `.trope-shell__sections` | the `<aside>` and its `<nav>` |
| `.trope-shell__main` | `<main>` |
| `.trope-shell__footer`, `__footer-nav`, `__note` | footer parts |
| `a[aria-current="page"]` | links to the current page |
| `a[aria-current="true"]` | links whose section is current (`active`) |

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
- Every link to the current page gets `aria-current="page"`, in every nav it appears in, and a
  link to its section gets `aria-current="true"`.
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
