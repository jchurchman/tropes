# List → detail

`tropes/list-detail` · `<trope-list-detail>`

A searchable, filterable list of items; choosing one opens its detail view. Your app says
which item is open, usually from the URL. The same config also produces tools an agent can call.

**Use it** for anything that's "a list of things you click to see more": projects, posts,
products, ships.
**Use [table](table.md) instead** when people compare items across columns rather than
reading them one at a time. Both take the same [collection](#the-collection) config.
**Use [detail](detail.md)** for an item's own page, opened from a table or a board.

## Quick start

```ts
import { defineListDetail, defineListDetailElement } from "tropes/list-detail";

defineListDetailElement(); // registers <trope-list-detail>

const element = document.querySelector("trope-list-detail");
element.config = defineListDetail({
  name: { singular: "project" },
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
  itemHref: (id) => (id ? `/projects/${id}` : "/projects"),
  onNavigate: (href) => router.push(href), // leave out if each URL is its own page
});
element.openId = idFromUrl; // null shows the list
element.items = await fetch("/projects.json").then((r) => r.json());
```

See [Your data](data.md) for loading, errors and updates, and [Navigation](navigation.md) for
`openId`, including a version without a router.

## The collection

The base of the config is a *collection*, shared with [table](table.md) and the agent tools:

| Option | |
|---|---|
| `name` | `{ singular, plural? }`. Plural defaults to singular + "s". Used in labels and tool names. |
| `description` | A sentence or two for agents. |
| `items` | Usually left out: set the element's `items` property instead ([Your data](data.md)). An array works for data that never changes, and a function gets the query (`{ text, filters, sort }`) and returns one (sync or async). |
| `filtering` | Who applies the query: `"local"` (default, tropes does, in the browser) or `"source"` (your `items` function did). See [Searching at the source](#searching-at-the-source). |
| `id` | The field holding each item's unique, URL-safe id. |
| `fields` | `{ key, label?, type?, options?, value?, render?, description? }` per field. See below. |
| `search` | Fields the search box looks in. Omit for no search box. |
| `filters` | Fields offered as dropdown filters. The choices are the field's [`options`](#fields-with-options), or the values in the data. |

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

### Checked field keys

In TypeScript, give the config your item type and a mistyped key is an error wherever you use one.
Computed fields aren't on the item, so list their names as a second type:

```ts
type Batch = { id: string; name: string; brewed: string };

const batches: CollectionConfig<Batch, "age"> = {
  name: { singular: "batch", plural: "batches" },
  id: "id",
  fields: [{ key: "id" }, { key: "name" }, { key: "age", type: "number", value: (b) => daysSince(b.brewed) }],
};

defineTable({ ...batches, columns: ["name", "age"] }); // "nmae" wouldn't compile
```

`defineTable<Batch, "age">`, `defineBoard`, `defineDetail` and `defineListDetail` take the same two
types. Annotate a shared collection as above: in a plain `const`, TypeScript sees each key as any
string, and won't accept it with an item type. Without an item type, keys aren't checked until setup.

### Fields with options

When a field holds one of a known set of values, list them once:

```ts
{
  key: "stage",
  options: [
    { value: "planned", label: "Planned" },
    { value: "fermenting", label: "Fermenting" },
    { value: "ready", label: "Ready to drink" },
  ],
}
```

- **Shown** by label, everywhere the field appears. `render` still wins, and gets the stored value.
- **Sorted** in the order you list them. Unlisted values come after, then empty ones.
- **Filters** offer every option in that order, even one no item has right now.
- **Search** finds labels as well as stored values.
- **The default edit form** uses a select, or checkboxes for `tags`. Mark an option `disabled: true` to
  show it there without letting anyone choose it.
- **Agents** get the stored values as an `enum`, with the labels in the description.
- **A [board](board.md)** grouped by the field gets a column for each option.

A plain string is its own label: `options: ["Keg", "Bottles"]`. For a `number` field, write each value
as a string (`"1"`); saving still gives you a number. A stored value that isn't listed shows as it is,
can be filtered by, and survives an edit.

### Searching and filtering

Search is case-insensitive and matches anywhere in the text. Filters match exact values; for
`tags`, an item matches if any tag does. The same function is exported on its own as
[`tropes/query`](query.md).

### Searching at the source

When the list is too big to load whole, or lives behind an API that searches better than the
browser can, set `filtering: "source"`. Your `items` function then receives the query and returns
exactly the items to show:

```ts
defineListDetail({
  // …
  filtering: "source",
  items: ({ text, filters, sort }) =>
    fetch(`/api/projects?q=${encodeURIComponent(text ?? "")}&status=${filters?.status ?? ""}`).then((r) => r.json()),
});
```

- tropes asks again whenever the query changes: right away for a filter, 250ms after typing
  stops for search. An answer that arrives after a newer request is ignored.
- It shows the results as they are, without searching, filtering or sorting them again.
- Filter dropdowns offer the values from the unfiltered list (the answer to an empty query), so
  they don't shrink as you filter.
- An empty query means "everything". There's no paging at the source yet.

## List and detail options

| Option | |
|---|---|
| `list.title` | Field shown as each row's name (required). |
| `list.subtitle`, `list.image`, `list.meta` | Extra row content. The title and these are drawn by the field's `render`, if it has one. Rows are links, so don't return links or buttons. |
| `list.sort` | `{ key, direction? }`, fixed order of the list. |
| `detail.body` | A field shown as the detail's main content, right under the heading with no label (an article's text). |
| `detail.fields` | Fields in the detail view, in order. Default: all except the title, id and body. |
| `heading` | The detail heading's level, 1 to 6. Default 2. |
| `itemHref` | `(id) => url`, with `null` for the list (required). |
| `onNavigate` | `(href) => void`. Called on a plain click on a row or the back link; pass it to your router. Without it the browser follows the link. |
| `onQuery` | `(query) => void`. Hands the search and filters to your app. See [Search, sort and page](navigation.md#search-sort-and-page). |
| `edit` | Adds editing to the detail view. See [Editing](#editing). |
| `onUnsaved` | `(unsaved) => void`. Called when the element's `unsaved` changes. See [Unsaved changes](navigation.md#unsaved-changes). |
| `labels` | Override any text, including the count ("5 projects"). |

## Editing

Give the config `edit: { onSave }` and the detail view gets an "Edit project" button. It swaps
the fields for a [form](form.md) prefilled with the item. tropes still stores nothing: saving
calls your `onSave(item, values)`.

```ts
edit: {
  onSave: async (project, values) => {
    const res = await fetch(`/api/projects/${project.slug}`, { method: "PATCH", body: JSON.stringify(values) });
    if (res.status === 409) return { fieldErrors: { name: "That name is taken." } };
    return { item: await res.json() }; // show the saved version at once
  },
},
```

- **Hidden fields aren't in `values`.** So a `PATCH` like this one, or `{ ...project, ...values }`, keeps their
  old value: untick "It has a warranty", and the hidden end date survives. Clear conditional fields yourself:
  `{ warrantyUntil: "", ...values }`.
- **What `onSave` returns:** errors (`{ error, fieldErrors }`) keep the form open and show them
  in its error summary; `{ item }` replaces the item on screen; nothing just closes the form, for
  when you set the new `items` before returning. If the config's `items` is a function, it's asked
  again. Throwing shows a generic message.
- **Fields:** by default the title, the body, then each detail field, never the id, picked by
  type: text, textarea for `longtext`, number, date, url for `url` and `image`, checkbox for
  `boolean`, and comma-separated text for `tags` (turned back into an array before `onSave`). A field
  with [`options`](#fields-with-options) gets a select, or checkboxes for `tags`. For anything more
  (required fields, hints), pass `edit.fields` as form field specs,
  and `edit.schema` for extra validation.
- **Field names** are the collection's, and one that isn't throws at setup. For a field that's only the
  form's, such as a reason for the change, add `formOnly: true`: it starts empty, and `onSave` gets its value.
- **Typed values:** `onSave` knows the item, and its values from `edit.fields`, as
  [`defineForm`](form.md#fields) does. If you write the type arguments out (`defineDetail<Batch>({ … })`),
  TypeScript stops inferring the fields, so wrap them: `edit: defineEdit({ fields, onSave })`. Without written
  type arguments, don't use `defineEdit`: it can't see the item type.
- **Keyboard and focus:** opening the form moves focus to its first field; Cancel or a
  successful save moves it back to the Edit button, and "Saved." is announced from a status
  region. Choosing another item leaves edit mode.
- **Cancel** drops any changes. To ask first, add `edit.confirmDiscard(item)`: it runs only when there are
  changes, and returning `false` keeps the form open. See [Unsaved changes](navigation.md#unsaved-changes).
- **If saving changes the id,** return the item and tropes calls `onNavigate` with its new URL.
- Edit mode isn't in the URL; reloading shows the item, not the form.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-ld` | the root; `data-collection` is the plural name |
| `.trope-ld__controls`, `.trope-ld__control` | search and filter area, each labelled control |
| `.trope-ld__error` | the `error` message, above both views |
| `.trope-ld__status` | count / loading / empty message |
| `.trope-ld__list`, `.trope-ld__row` | the `<ul>` and each row link (`data-id`) |
| `.trope-ld__title`, `__subtitle`, `__meta` | row parts |
| `.trope-ld__meta > [data-field]` | each `meta` value |
| `.trope-ld__list-view`, `.trope-ld__detail` | the two views; the hidden one has `hidden` |
| `.trope-ld__back`, `.trope-ld__heading` | back link, detail heading |
| `.trope-ld__body` | the `detail.body` field's content |
| `.trope-ld__edit`, `.trope-ld__edit-form` | the Edit button, and the form's container (the form inside has the [form's hooks](form.md#styling-hooks)) |
| `.trope-ld__notice` | the status line that says "Saved." |
| `.trope-ld__fields`, `.trope-ld__field--{type}` | the `<dl>` and each field group (`data-field`) |
| `.trope-value__tags`, `.trope-value__longtext` | shared value rendering |

The detail replaces the list. For a side-by-side layout, keep both visible with CSS
(`.trope-ld__list-view[hidden] { display: block }`).

## Accessibility

- Rows are real `<a href>` links: they open in new tabs, can be bookmarked, and work for
  crawlers and browser agents. Only plain left-clicks go to `onNavigate`.
- Search and filters are labelled and sit in a `role="search"` region.
- The count is a `role="status"` region, so narrowing the list is announced.
- Opening an item moves focus to its heading; going back returns focus to that row.
- The page you land on doesn't take focus; moving between items afterwards does, including with
  Back and Forward. Call `focus()` when your router mounts the element during in-app navigation.
- An unknown id shows a "doesn't exist" heading.

## Agent surface

```ts
import { createAgentTools } from "tropes/list-detail";

const { tools, call, itemSchema } = createAgentTools({ ...config, items: () => projects });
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
