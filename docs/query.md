# Query

`tropes/query` · functions

The search, filter and sort that [list-detail](list-detail.md) and [table](table.md) run in the
browser, as plain functions with no DOM. Use them in a `filtering: "source"` items function, on a
server, or in tests, and the results match what people see in the UI.

```ts
import { filterValues, searchItems } from "tropes/query";
import { projects } from "./projects"; // the same CollectionConfig the UI uses

// In an API route:
const rows = searchItems(projects, await db.allProjects(), { text: "web", filters: { status: "Active" }, sort: { key: "started", direction: "desc" } });

// The choices for the status filter:
const statuses = filterValues(projects, "status", await db.allProjects());
```

## How matching works

- **Text** matches anywhere in the collection's `search` fields, ignoring case. Arrays (tags) are
  searched item by item.
- **Filters** match exact values. A `tags` field matches if any of its tags does. Empty filter
  values are ignored.
- **Sort** compares numbers as numbers, dates as dates, and text naturally ("Item 2" before
  "Item 10"), with empty values last. A field with [`options`](list-detail.md#fields-with-options) sorts in
  their order, and text matches their labels too. `direction: "desc"` reverses it.

## Functions

| Function | Returns |
|---|---|
| `searchItems(collection, items, query)` | the items that match `query` (`{ text?, filters?, sort? }`), sorted |
| `filterValues(collection, key, items)` | every distinct value of a field across the items, sorted; for a field with `options`, those first, in their order |

## Reference

[reference/query](reference/query.md).
