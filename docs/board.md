# Board

`tropes/board` · `<trope-board>`

A Kanban board: cards in columns, moved by dragging or, for keyboards, screen readers and touch,
with each card's Move menu. Every move is announced and saved through your `onMove`.

**Use it** for work that moves through stages: tasks, applications, orders.
**Use [table](table.md) or [list-detail](list-detail.md) instead** when nobody moves things
between stages by hand. A board built on the same [collection](list-detail.md#the-collection)
config can sit next to them.

## Quick start

```ts
import { defineBoard, defineBoardElement } from "tropes/board";

defineBoardElement(); // registers <trope-board>

const board = document.querySelector("trope-board");
board.config = defineBoard({
  name: { singular: "card" },
  title: "Roadmap",
  id: "id",
  fields: [{ key: "id" }, { key: "title" }, { key: "status" }, { key: "owner" }],
  columns: [
    { id: "todo", label: "To do" },
    { id: "doing", label: "Doing", limit: 3 },
    { id: "done", label: "Done" },
  ],
  board: { column: "status", title: "title", meta: ["owner"] },
  onMove: async (card, to) => {
    const res = await fetch(`/api/cards/${card.id}`, { method: "PATCH", body: JSON.stringify({ status: to.column, after: to.before }) });
    if (!res.ok) return { error: `Couldn't move “${card.title}”.` };
    void refresh(); // not awaited: if this fails, the move is still saved, so it mustn't be undone
  },
});

async function refresh() {
  try {
    board.items = await fetch("/api/cards").then((r) => r.json());
    board.error = undefined;
  } catch {
    board.error = "Couldn't load the cards.";
  }
}
void refresh();
```

See [Your data](data.md) for loading, errors, and updating the cards yourself after a move.

## Options

Everything from the [collection](list-detail.md#the-collection) (`name`, `items`, `id`, `fields`,
`description`, …), plus:

| Option | |
|---|---|
| `title` | Names the board. |
| `columns` | `{ id, label, limit? }[]`, in order. Default: one for each of the column field's [`options`](list-detail.md#fields-with-options); write them out to set a limit. A `limit` shows as "3 of 5" and marks the column when it's over; moves past it still work. |
| `board.column` | Field holding each card's column id. Cards in an unknown column go to the first. |
| `board.title` | Field shown as each card's title. It's drawn by the field's `render`, if it has one; announcements and button names use the plain value. With `cardHref` it goes inside a link, so don't return links or buttons. |
| `board.meta` | Small extra fields on each card. |
| `search`, `filters` | Fields to search in, and fields to filter by. See [Search and filters](#search-and-filters). |
| `cardHref` | `(id, item) => url`. Makes card titles links, e.g. to the card's detail page. |
| `onNavigate` | `(href) => void`. Called on a plain click on that link; pass it to your router ([Navigation](navigation.md)). Without it the browser follows the link. |
| `onMove` | `(item, { column, index, before?, after? })`. Save the move here; `before` and `after` are the ids of its new neighbours. Return `{ error }` or throw to undo it. |
| `onQuery` | `(query) => void`. Hands the search and filters to your app. See [Search, sort and page](navigation.md#search-sort-and-page). |
| `labels` | Every piece of text, including the announcements. |

Cards keep the order of `items`. A move shows at once; if `onMove` fails, the card
goes back and the error is announced. Only that card goes back: other moves made meanwhile stay, and if
the same card has already been moved again, the later move decides where it ends up.

## Search and filters

Set `search` and `filters` to get a search box and dropdowns above the columns. They hide cards;
they don't take them out of their columns:

- **Moves use the whole column.** Move up and Move down go past the next card you can see. Move to
  top, Move to bottom and moves to another column use the real top and bottom. A dropped card lands
  right after the visible card above it. `index`, `before` and `after` in `onMove` count hidden
  cards, so the order you save is right, and so do the positions in announcements.
- **Headings say both numbers:** "2 shown, 4 of 5". The limit still counts every card.
- **The number of matches is announced**, and a column whose cards are all hidden says "No matching
  cards".

`filtering: "source"` isn't supported with these: your server would return only the matches, and the
board needs every card to know a card's neighbours and each column's count. It throws an error.

## Moving cards

| How | |
|---|---|
| **Move menu** (keyboard, screen readers, touch) | Each card has a Move button. It opens a menu: Move to each other column, Move up, Move down, Move to top, Move to bottom (only the ones that apply). |
| **Drag and drop** (mouse) | Drag a card; a placeholder shows where it will land. |

The Move menu follows the ARIA menu button pattern:

| Key | Does |
|---|---|
| Enter, Space, ↓ | open the menu and focus its first item (↑ opens on the last) |
| ↓ / ↑ | next / previous item (wrapping) |
| Home / End | first / last item |
| Enter | do it |
| Escape | close, back to the Move button |
| Tab | close and move on |

## Accessibility

- **Every move works without a mouse.** Dragging is the extra, not the only way: native drag and
  drop is mouse-only on many devices and invisible to screen readers.
- **Announced:** each move is read out from a hidden live region ("Moved “Fix login” to Done, 2 of
  4."), and so is a failed one.
- **Focus follows the card:** after a move from the menu, focus is on that card's Move button in
  its new place, so you can keep going.
- **Structure:** the board is a named `<section>`; each column is a `<section>` labelled by its
  heading (label and count); cards are list items with a heading, so screen-reader users can jump
  by heading or list.
- **Named buttons:** each Move button's name includes its card ("Move Fix login"), so a list of
  buttons isn't twelve "Move"s.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-board`, `__columns` | the board and its column container |
| `.trope-board__error`, `__status` | the `error` message, and "Loading…" |
| `.trope-board__controls`, `__control`, `__results` | search and filter area, each labelled control, and the number of matches |
| `.trope-board__column`, `[data-column]`, `[data-over-limit]` | each column |
| `.trope-board__column-title`, `__count`, `__empty` | its heading, count, and empty message |
| `.trope-board__cards`, `__card`, `[data-id]`, `--dragging` | the list and each card |
| `.trope-board__card-title`, `__card-meta`, `__card-actions` | card parts |
| `.trope-board__card-meta > [data-field]` | each `meta` value |
| `.trope-board__move`, `__menu`, `__menu-item` | the Move button and its menu |
| `.trope-board__placeholder` | where a dragged card will land |

The menu is a [popover](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API), so a scrolling
board can't clip it. tropes places it: under its button, or above when there's more room there, and it
follows the button when the page scrolls. Style its look, not its position. Browsers give popovers a
border, padding and background of their own to override.

## Agent surface

```ts
import { createAgentTools } from "tropes/board";
const { tools, call } = createAgentTools({ ...config, items: () => cards });
// list_cards, get_card, and move_card({ id, column, position? })
await call("move_card", { id: "42", column: "done" }); // → { ok: true, column: "done", position: 3 }
```

`move_card` goes through the same `onMove`; `position` counts from 1 and defaults to the bottom.

## Not in v1

Moving columns, adding or editing cards on the board (use [list-detail's edit mode](list-detail.md#editing)
or your own dialog), swimlanes, and touch dragging.

## Reference

[reference/board](reference/board.md).
