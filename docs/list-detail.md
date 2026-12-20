# List → detail

`tropes/list-detail` · `<trope-list-detail>`

A searchable, filterable list of items; choosing one opens its detail view. The open item lives
in the URL. The same config also produces tools an agent can call.

**Use it** for anything that's "a list of things you click to see more": projects, posts,
products, ships.
**Use [table](table.md) instead** when people compare items across columns rather than
reading them one at a time. Both take the same [collection](#the-collection) config.

## Quick start

```ts
import { defineListDetail, defineListDetailElement } from "tropes/list-detail";

defineListDetailElement(); // registers <trope-list-detail>

document.querySelector("trope-list-detail").config = defineListDetail({
  name: { singular: "project" },
  items: () => fetch("/projects.json").then((r) => r.json()),
  id: "slug",
  fields: [
    { key: "slug" },
    { key: "name" },
    { key: "summary" },
    { key: "description", type: "longtext" },
    { key: "started", type: "date" },
    { key: "stack", type: "tags" },
  ],
  search: ["name", "summary"],
  filters: ["stack"],
  list: { title: "name", subtitle: "summary", meta: ["stack"], sort: { key: "started", direction: "desc" } },
});
```

## The collection

The base of the config is a *collection*, shared with [table](table.md) and the agent tools:

| Option | |
|---|---|
| `name` | `{ singular, plural? }`. Plural defaults to singular + "s". Used in labels and tool names. |
| `description` | A sentence or two for agents. |
| `items` | An array, or a function returning one (sync or async). You own the fetching. |
| `id` | The field holding each item's unique, URL-safe id. |
| `fields` | `{ key, label?, type?, value?, render?, description? }` per field. See below. |
| `search` | Fields the search box looks in. Omit for no search box. |
| `filters` | Fields offered as dropdown filters; options come from the data. |

Field types decide both how a value is shown and how it's described to agents:

| `type` | Shown as | Agent schema |
|---|---|---|
| `text` (default) | text | string |
| `longtext` | paragraphs (split on blank lines) | string |
| `number` | localized number | number |
| `date` | `<time>`, medium date | string, `format: date` |
| `url` | link | string, `format: uri` |
| `image` | `<img>` (alt is the item's title) | string, `format: uri` |
| `tags` | `<ul>` of tags | array of strings |
| `boolean` | Yes / No | boolean |

`value: (item) => …` computes a field instead of reading `item[key]`. `render: (value, item)
=> Node | string` draws it yourself (an X-Wing maneuver dial, a markdown body); `type` still
describes it to agents. What `render` returns is inserted as-is, so only return HTML you trust. Labels default to the key
in title case. Referring to a key that isn't a field throws at setup, naming the key.

Search is case-insensitive and matches anywhere in the text. Filters match exact values; for
`tags`, an item matches if any tag does.

## List and detail options

| Option | |
|---|---|
| `list.title` | Field shown as each row's name (required). |
| `list.subtitle`, `list.image`, `list.meta` | Extra row content. |
| `list.sort` | `{ key, direction? }`, fixed order of the list. |
| `detail.body` | A field shown as the detail's main content, right under the heading with no label (an article's text). |
| `detail.fields` | Fields in the detail view, in order. Default: all except the title, id and body. |
| `routing` | `"query"` (default, `?project=slug`), `"hash"` (`#project=slug`) or `"none"`. |
| `param` | URL parameter name. Default: the singular name. |
| `labels` | Override any text, including the count ("5 projects"). |

## Events

| Event | `detail` | When |
|---|---|---|
| `trope-list-detail:select` | `{ id }` (`null` for the list) | the open item changes, including back/forward |

## Styling hooks

| Selector | What |
|---|---|
| `.trope-ld` | the root; `data-collection` is the plural name |
| `.trope-ld__controls`, `.trope-ld__control` | search and filter area, each labelled control |
| `.trope-ld__status` | count / loading / empty message |
| `.trope-ld__list`, `.trope-ld__row` | the `<ul>` and each row link (`data-id`) |
| `.trope-ld__title`, `__subtitle`, `__meta` | row parts |
| `.trope-ld__list-view`, `.trope-ld__detail` | the two views; the hidden one has `hidden` |
| `.trope-ld__back`, `.trope-ld__heading` | back link, detail heading |
| `.trope-ld__body` | the `detail.body` field's content |
| `.trope-ld__fields`, `.trope-ld__field--{type}` | the `<dl>` and each field group (`data-field`) |
| `.trope-value__tags`, `.trope-value__longtext` | shared value rendering |

The detail replaces the list. For a side-by-side layout, keep both visible with CSS
(`.trope-ld__list-view[hidden] { display: block }`).

## Accessibility

- Rows are real `<a href>` links: they open in new tabs, can be bookmarked, and work for
  crawlers and browser agents. Only plain left-clicks are handled in the page.
- Search and filters are labelled and sit in a `role="search"` region.
- The count is a `role="status"` region, so narrowing the list is announced.
- Opening an item moves focus to its heading; going back returns focus to that row.
- Back/forward and direct links to `?project=slug` work, including `?project=slug#section`.
  Moving to another item drops the previous item's `#section`. An unknown id shows a "doesn't
  exist" message.

## Agent surface

```ts
import { createAgentTools } from "tropes/list-detail";

const { tools, call, itemSchema } = createAgentTools(config);
// tools: list_projects, get_project (name, description, JSON Schema inputSchema)
await call("list_projects", { query: "web", stack: "TypeScript", limit: 10 });
await call("get_project", { id: "tropes" });
```

- `list_<plural>` takes `query` (if `search` is set), one argument per filter, `limit` (1–100,
  default 20) and `offset`. It returns `{ total, offset, items, facets }`, where items carry the
  id plus the row's title, subtitle and meta fields, and `facets` lists every valid filter value.
- `get_<singular>` takes `{ id }` and returns every field, or `{ error }`.
- The tools use the exact same search and filter code as the UI.
- Tool definitions use MCP's shape. Expose them from an MCP server, an API route, or your chat
  app's tool loop. Tropes doesn't run a server.

## Reference

[reference/list-detail](reference/list-detail.md). Custom rendering:
[Writing a renderer](renderers.md).
