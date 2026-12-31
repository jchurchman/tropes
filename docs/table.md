# Table

`tropes/table` · `<trope-table>`

A real `<table>` with sortable columns, search, filters and paging, built from the same
[collection](list-detail.md#the-collection) config as list-detail.

**Use it** when people compare items across columns.
**Use a plain `<table>`** for small, static data that nobody sorts or filters.
**Use [list-detail](list-detail.md)** when each item is read on its own.

## Quick start

```ts
import { defineTable, defineTableElement } from "tropes/table";
import { projects } from "./projects"; // a CollectionConfig, shared with list-detail

defineTableElement(); // registers <trope-table>

document.querySelector("trope-table").config = defineTable({
  ...projects,
  columns: ["name", "status", "started", "stack"],
  sort: { key: "started", direction: "desc" },
  sortable: ["name", "status", "started"],
  pageSize: 20,
  rowHref: (id) => `/projects?project=${encodeURIComponent(id)}`,
});
```

## Options

Give it rows with its `items` property; see [Your data](data.md).

Everything from the [collection](list-detail.md#the-collection) (`name`, `items`, `id`,
`fields`, `search`, `filters`, `filtering`, `description`), plus:

| Option | |
|---|---|
| `columns` | Field keys shown as columns, in order. Default: every field except the id. |
| `rowHeader` | Column whose cell names the row. Default: the first column. Must be a column. |
| `sort` | Initial sort, `{ key, direction? }`. |
| `sortable` | Columns people can sort by. Default: all of them. |
| `pageSize` | Rows per page. Default: no paging. |
| `rowHref` | `(id, item) => url`. Makes each row header a link, e.g. to the item's detail page. |
| `onNavigate` | `(href) => void`. Called on a plain click on that link; pass it to your router ([Navigation](navigation.md)). Without it the browser follows the link. |
| `onQuery` | `(query) => void`. Hands the search, filters, sort and page to your app. See [Search, sort and page](navigation.md#search-sort-and-page). |
| `labels` | Override any text: caption, pager, count, loading/empty messages. |

Sorting a column sorts ascending; sorting it again flips the direction. Searching, filtering or
re-sorting returns to page 1.

With `filtering: "source"` ([how it works](list-detail.md#searching-at-the-source)), your `items`
function also gets the sort, and a click on a column header asks it again. Paging stays in the
browser, over the rows it returned.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-table` | the root |
| `.trope-table__controls`, `.trope-table__control` | search and filter area |
| `.trope-table__error` | the `error` message |
| `.trope-table__status` | count / loading / empty message |
| `.trope-table__scroll` | the scroll region around the table; give it `overflow-x: auto` |
| `caption` | the table's name (defaults to the plural, capitalized) |
| `[data-field]`, `[data-type]` | every cell and column header: the field's key and [type](list-detail.md#fields), e.g. `[data-type="number"] { text-align: right; }` |
| `thead th`, `th[aria-sort]` | column headers; the sorted one has `aria-sort` |
| `.trope-table__sort`, `.trope-table__sort-indicator` | sort button and its ▲/▼ |
| `tr[data-id]`, `tbody th` | rows and row headers |
| `.trope-table__pager`, `.trope-table__page` | the pager and its "Page 1 of 3" text |
| `.trope-value__tags`, `.trope-value__longtext` | shared value rendering |

## Accessibility

- A `<caption>` names the table; column headers have `scope="col"`; each row has a row header
  (`<th scope="row">`), so screen readers announce cells with their row and column.
- Sortable headers are buttons. The sorted column carries `aria-sort`, and focus stays on the
  button you pressed.
- The table sits in a focusable `role="region"` labelled by the caption, so wide tables can be
  scrolled with the keyboard.
- The row count is a `role="status"` region; the pager is a labelled `<nav>` with Previous/Next
  buttons that disable at the ends.

## Agent surface

```ts
import { createAgentTools } from "tropes/table";
const { tools, call } = createAgentTools({ ...config, items: () => projects });
```

Same tools as [list-detail](list-detail.md#agent-surface): `list_<plural>` and
`get_<singular>`. List results carry the table's columns.

## Not in v1

Column resizing or reordering, row selection, inline editing, sticky headers (use CSS),
and virtualized rendering.

## Reference

[reference/table](reference/table.md). Custom rendering: [Writing a renderer](renderers.md).
