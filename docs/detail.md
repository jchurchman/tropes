# Detail

`tropes/detail` · `<trope-detail>`

One item on its own page: its name as the heading, its fields, and optionally an edit form. It's the
page a [table](table.md) row or a [board](board.md) card links to, built from the same collection
config.

**Use it** when items are listed somewhere else (a table, a board, search results) and each needs a
page of its own.
**Use [list-detail](list-detail.md) instead** when the list and the item belong on one page. Its
detail view is this same code.

## Quick start

```ts
import { defineDetail, defineDetailElement } from "tropes/detail";

defineDetailElement(); // registers <trope-detail>

const detail = document.querySelector("trope-detail");
detail.config = defineDetail({
  ...batches, // the collection your table uses: name, id, fields
  title: "name",
  heading: 1,
  detail: { body: "notes", fields: ["style", "brewed", "og", "fg"] },
  back: { href: "/batches", label: "All batches" },
  onNavigate: (href) => router.push(href),
  edit: {
    onSave: async (batch, values) => {
      detail.item = await api.save(batch.id, values);
    },
  },
});

detail.item = await api.get(id); // null if there's no such batch
```

## The item

| Property | |
|---|---|
| `item` | The item; `undefined` while it's loading, `null` if it doesn't exist. |
| `error` | A message to show, such as that loading failed, or `undefined`. It's announced when it appears. |

| `item` | Shows |
|---|---|
| `undefined` | "Loading batch…", or nothing but the `error` if there is one |
| `null` | a heading: "That batch doesn't exist." |
| an item | the item |

Set a new object when the item changes; setting the same one again does nothing, and tropes never
changes it. A new item redraws in place and keeps focus, but an open edit form is never redrawn, so
nothing typed is lost, unless the new item has a different id: then editing ends. Setting `config` again starts over, but keeps `item` and `error`. See
[Your data](data.md).

## Options

Everything from the [collection](list-detail.md#the-collection) that describes an item (`name`, `id`,
`fields`, `description`), so you can pass the same object your table or board uses, plus:

| Option | |
|---|---|
| `title` | Field shown as the heading (required). It's drawn by the field's `render`, if it has one. |
| `heading` | The heading's level, 1 to 6. Default 2. Use 1 when the item is the page. |
| `detail.body` | A field shown as the main content, right under the heading with no label. |
| `detail.fields` | Fields shown in a `<dl>`, in order. Default: all except the id, title and body. |
| `back` | `{ href, label }`. A link above the item, such as back to the board it came from. |
| `onNavigate` | `(href) => void`. Called on a plain click on the back link; pass it to your router ([Navigation](navigation.md)). |
| `edit` | `{ onSave, confirmDiscard?, fields?, schema? }`. Adds an Edit button; see [Editing](list-detail.md#editing). |
| `onUnsaved` | `(unsaved) => void`. Called when the element's `unsaved` changes. See [Unsaved changes](navigation.md#unsaved-changes). |
| `labels` | `loading`, `notFound`, `edit`, `save`, `saving`, `saved`. |

Editing works as it does in list-detail. `onSave(item, values)` saves; return errors to keep the form
open, or `{ item }` to show the saved item at once. Otherwise set `item` yourself. If saving changes the
item's id, navigate to its new URL.

## Focus

Drawing the element never moves focus, because on a fresh page load it shouldn't. When your app
navigates to it, call `focus()`:

```ts
detail.focus(); // the heading now, or as soon as the item (or "doesn't exist") is shown
```

It works before the element is in the page, so a router can call it as it mounts the page. While
editing, focus moves into the form, then back to the Edit button.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-detail` | the root `<article>`; `data-collection` is the plural name; `aria-busy` while loading |
| `.trope-detail__back` | the back link |
| `.trope-detail__error` | the `error` message |
| `.trope-detail__notice` | the status line that says "Saved." |
| `.trope-detail__detail-body` | everything from the heading down |
| `.trope-detail__heading` | the heading |
| `.trope-detail__status` | "Loading batch…" |
| `.trope-detail__body` | the `detail.body` field |
| `.trope-detail__fields`, `.trope-detail__field--{type}` | the `<dl>` and each field group (`data-field`) |
| `.trope-detail__edit`, `.trope-detail__edit-form` | the Edit button and the form's container |

## Accessibility

- The item's name is a real heading at the level you choose, so it can be the page's `h1`, and
  "doesn't exist" is a heading too.
- Field names and values are a `<dl>`.
- The error is a `role="alert"`, and "Saved." comes from a `role="status"` region.
- Focus moves only when you call `focus()`, or into and out of the edit form.

## Agent surface

None of its own: an agent reads one item with list-detail's or table's `get_<singular>` tool, from the
same collection.

## Reference

[reference/detail](reference/detail.md). Custom rendering: [Writing a renderer](renderers.md).
