# Tabs

`tropes/tabs` · `<trope-tabs>`

Tabs that follow the ARIA tabs pattern, built from plain sections so the page still reads in
order without JavaScript.

**Use it** to switch between views of the same thing: a project's overview, specs and history; a
settings page's sections.
**Use links instead** when each "tab" is really its own page (it should have its own URL), and
**use `<details>`** when several sections may be open at once.

## Quick start

```html
<trope-tabs id="project">
  <section data-tab="Overview"><p>What it is.</p></section>
  <section data-tab="Specs"><p>Numbers.</p></section>
  <section><h2>History</h2><p>When.</p></section>
</trope-tabs>
```

```ts
import { defineTabsElement } from "tropes/tabs";

defineTabsElement(); // registers <trope-tabs>
document.querySelector("#project").config = { label: "About this project" };
```

Each child with `data-tab="Label"` becomes a tab, as does a child holding a heading (the
heading's text is the label). Without JavaScript they're just sections.

## Options

| Option | |
|---|---|
| `label` | Names the tab list for screen readers. Required. |
| `tabs` | `{ id, label, content }[]` instead of children. `content` is text, a node, or a function called the first time that tab opens. |
| `selected` | Id of the tab open at first. Ids come from `tabs`, or from the child's `id`, or its label in kebab case. |
| `activation` | `"auto"` (default): arrow keys open tabs as they move. `"manual"`: arrows move focus, Enter or Space opens. Use manual when opening a tab is slow. |
| `orientation` | `"horizontal"` (default, ←/→) or `"vertical"` (↑/↓). |

`element.selected` reads or sets the open tab's id.

## Keyboard

| Key | Does |
|---|---|
| Tab | into the tab list (one stop: the open tab), then into the open panel |
| ← / → (↑ / ↓ when vertical) | previous / next tab, wrapping at the ends |
| Home / End | first / last tab |
| Enter / Space | open the focused tab (manual activation) |

## Accessibility

- `role="tablist"` with `aria-label`, `role="tab"` buttons with `aria-selected` and
  `aria-controls`, `role="tabpanel"` panels labelled by their tab.
- Roving tabindex: only the open tab (or, with manual activation, the focused one) is in the tab
  order, so the whole list is one Tab stop.
- Panels are focusable (`tabindex="0"`), so the panel is the next stop even when it holds no
  links.
- Vertical lists set `aria-orientation="vertical"`.

## Events

| Event | `detail` | When |
|---|---|---|
| `trope-tabs:change` | `{ id }` | another tab opens |

## Styling hooks

| Selector | What |
|---|---|
| `.trope-tabs` | the root; `data-orientation="vertical"` when vertical |
| `.trope-tabs__list` | the tab list |
| `.trope-tabs__tab`, `[aria-selected="true"]` | each tab, and the open one |
| `.trope-tabs__panel` | each panel; closed panels have `hidden` |

## Agent surface

None. Tab panels are all in the page; agents reading the DOM get every panel's content.

## Reference

[reference/tabs](reference/tabs.md).
