# On a server

Draw tropes as HTML before the page reaches the browser, for each request or when a static site is built.

People see the content before any JavaScript runs, and search engines and agents that don't run it can read
it. Once it does run, each element takes over its own HTML. This docs site is built this way.

- **In React,** use the [components](#in-react): they do both halves.
- **Anywhere else,** call [`renderTrope`](#quick-start) on the server, and set the elements' properties in the browser.

## Quick start

On the server, or in a build script:

```ts
import { renderTrope } from "tropes/server";
import { shell, table } from "./configs"; // the same file the browser imports

const items = await db.items();

const html = renderTrope("trope-shell", {
  config: shell,
  current: request.url,
  actions: `<button type="button" id="sign-out">Sign out</button>`,
  children: `<h1>Items</h1> ${renderTrope("trope-table", { config: table, items })}`,
});
```

`html` is a whole `<trope-shell>` element, ready to go in the page. `children` and `actions` are put in as
they are, so only pass HTML you trust.

In the browser, set the same properties, with `config` last:

```ts
import { shell, table } from "./configs";

defineShellElement();
defineTableElement();

document.querySelector("trope-shell").config = shell;
const element = document.querySelector("trope-table");
element.items = JSON.parse(document.querySelector("#items").textContent);
element.config = table;
```

## Passing the data on

The browser needs the items the server used. Put them in the page as JSON:

```ts
const json = JSON.stringify(items).replace(/</g, "\\u003c");
const script = `<script type="application/json" id="items">${json}</script>`;
```

The `replace` matters: without it, an item containing `</script>` could run code in your page.

You can fetch them instead. The server's rows stay on screen until you set `items` or `error`, so there's no
"Loading…" in between.

A config can't be sent as JSON, because it holds functions. Import it on both sides.

## `renderTrope(tag, props, options?)`

| `tag` | `props`, besides `config` and `renderer` |
|---|---|
| `"trope-table"` | `items`, `query`, `error` |
| `"trope-board"` | `items`, `query`, `error` |
| `"trope-list-detail"` | `items`, `openId`, `query`, `error` |
| `"trope-detail"` | `item`, `error` |
| `"trope-shell"` | `current` (required), `children`, `actions` |
| `"trope-form"`, `"trope-wizard"`, `"trope-auth"` | |

They're the elements' own properties. Two differ:

- **`items` can't come from a function in the config,** because drawing doesn't wait. Ask for the items first. An
  array in the config works.
- **`current` is required,** because a server has no address bar.

| Option | |
|---|---|
| `attributes` | Attributes for the element, such as `{ class: "wide" }`. If a page has two tropes of one kind whose configs share a name, give each an `id`. |
| `locale` | The language for dates and numbers, such as `"en-GB"`. Default: the server's. |

In the browser, dates and numbers are drawn again in the reader's own format, so they can change slightly.

The command palette and the cookie banner aren't drawn on a server. Nor is anything streamed: each call returns the
finished HTML.

## What the browser does

When an element gets its `config`, it draws over the server's HTML in one step. The markup is the same, so
nothing moves. These carry over:

- text typed into fields and the search box, and choices made;
- focus, with the text cursor's place;
- opened and closed sections, and scroll positions.

Your own content inside a shell is moved, not drawn again, so it keeps everything.

Until then, links work and the page can be read, but the buttons, search and sorting do nothing.

## In React

`tropes/react` has a component for each element. They draw on the server, and register the element themselves:

```tsx
import { TropeShell, TropeTable } from "tropes/react";

export function ItemsPage({ items, path }) {
  return (
    <TropeShell config={shell} current={path} actions={<SignOut />}>
      <h1>Items</h1>
      <TropeTable config={table} items={items} />
    </TropeShell>
  );
}
```

| Component | Props |
|---|---|
| `TropeTable`, `TropeBoard`, `TropeListDetail`, `TropeDetail`, `TropeForm`, `TropeWizard`, `TropeAuth` | the element's properties, `locale` for the server, and any HTML attributes |
| `TropeShell` | `config`, `current`, `renderer`, `actions`, `children`, and any HTML attributes |

- **Use these rather than `<trope-table>` in an app that renders on a server.** When React takes over a server's
  HTML, it doesn't set an element's properties, so the plain element would stay empty. In an app that only runs in
  the browser, either works.
- **Put header actions in `actions`,** not in a child with `slot="actions"`, or the server draws them in the page.
- **Listen to an element's events** with `on` and the event's name: `ontrope-form:success={(event) => …}`.
- **`ref` is the element,** so `ref.current.focus()` works.
- **In Next.js,** configs hold functions, so a page that uses these is a client component (`"use client"`). Next
  still draws it on the server. tropes hasn't been tested with Next yet.

[Keeping `config` the same object](navigation.md#in-react) matters as much here.

## Custom drawing

A field's `render` and your own [renderers](renderers.md) run on the server too. `document` is a small stand-in there
while they do. They can:

- create elements and text, and set properties, attributes, classes, styles and `innerHTML`;
- add, move and clone nodes, including from a `<template>`;
- add event listeners, which do nothing.

They can't search the page (`querySelector` throws) or measure anything. Do that after an event, not while drawing.
If your own `isCurrent` or `active` reads `location`, use the `current` it's given instead.

## Reference

[reference/server](reference/server.md).
