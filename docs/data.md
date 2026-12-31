# Your data

Your app holds the data; tropes draws it. This page is about [table](table.md),
[list-detail](list-detail.md) and [board](board.md), which work the same way.

Data goes in through a property, and what people do comes out through callbacks (`onSave`,
`onMove`). tropes doesn't fetch, cache or store your data, and never changes the arrays or objects
you give it.

```ts
const table = document.querySelector("trope-table");
table.config = defineTable({ /* columns, search, … and no items */ });

let batches = [];
function show(next) {
  batches = next;
  table.items = next;
}

try {
  show(await api.list());
} catch {
  table.error = "Couldn't load batches.";
}
```

In React 19, pass them as props:

```tsx
<trope-table config={config} items={batches} error={error} />
```

Keep `config` outside the component or in `useMemo`. A new config object starts the element over, and drops
what someone was typing. If that happens, tropes warns in the console. See [In React](navigation.md#in-react).

## The two properties

| Property | |
|---|---|
| `items` | An array, or `undefined` while it's loading. |
| `error` | A message to show, or `undefined`. It's announced when it appears. |

| `items` | `error` | Shows |
|---|---|---|
| `undefined` | | "Loading batches…" |
| `undefined` | set | the message |
| an array | | the items |
| an array | set | the message, with the items still below it |

Clearing `error` is up to you, usually when a load succeeds. To refresh in the background, leave the
old `items` in place until the new ones arrive.

## Changing the data

Make a new array and set it. Setting the same array again does nothing, so changing an array in place
won't show.

```ts
onSave: async (batch, values) => {
  const saved = await api.save(batch.id, values);
  show(batches.map((b) => (b.id === saved.id ? saved : b)));
},
```

New items redraw the element and keep what the person was doing:

- **Search, filters, sort and page.** If there are now fewer pages, the table goes to the last one. A
  chosen filter stays chosen even if nothing matches it any more.
- **Keyboard focus**, on the same row or card, or on the one that took its place.
- **The open item** in list-detail, redrawn if it changed. Which one is open is up to you too: see
  [Navigation](navigation.md).
- **An edit form.** It's never redrawn while it's open, so nothing typed is lost. `onSave` gets the
  newest version of the item.
- **An open Move menu or a card being dragged.** The board waits until it's over, then redraws.

### While a board move is being saved

The moved card stays where the person put it, and everything else follows the new items. Once it's
saved, it stays there until the next items you set. If the save fails, it goes where the newest items
have it.

Those next items decide the order too, so put the card where it was dropped. `before` and `after` are
its new neighbours:

```ts
onMove: async (card, to) => {
  const others = cards.filter((c) => c.id !== card.id);
  const above = others.findIndex((c) => c.id === to.before);
  const below = others.findIndex((c) => c.id === to.after);
  const at = above >= 0 ? above + 1 : below >= 0 ? below : others.length;
  const next = [...others.slice(0, at), { ...card, status: to.column }, ...others.slice(at)];
  await api.saveOrder(next);
  show(next);
},
```

## `items` in the config

For data that never changes, `items` can go in the config as an array. It can also be a function,
which tropes calls with the current query. That's how you [search at the
source](list-detail.md#searching-at-the-source), when a server does the searching.

The `items` property wins over the config's. The exception is `filtering: "source"`, where setting the
property throws, because the function has to answer each search.

Agent tools always need `items` in the config, since they have no element to read from:

```ts
createAgentTools({ ...config, items: () => batches });
```

## On a server

Every module can be imported where there's no browser, such as in Node. So a server can share your config
files and run the agent tools (`createAgentTools`, `createFormTool`, `createWizardTool`), `llmsTxt` and
the [query functions](query.md).

In TypeScript, the types mention browser ones such as `HTMLElement`. If your server's `lib` leaves out
`"DOM"`, turn on `skipLibCheck`.

`defineTableElement()` and the others do nothing on a server, so shared code can call them. tropes doesn't
render HTML on a server yet: the elements draw themselves once they're in a page.
