# Navigation

Your app owns the URL. tropes draws links, tells you when someone follows one, and shows what you say
is open. It never changes the address or listens for the Back button to decide what to show. This page
is about [list-detail](list-detail.md), [table](table.md), [board](board.md) and [shell](shell.md).

## Links

You say where each link goes:

| Trope | Option |
|---|---|
| list-detail | `itemHref: (id) => url`, with `null` for the list. Required. |
| table | `rowHref: (id, item) => url` |
| board | `cardHref: (id, item) => url` |
| shell | the `href` of each link |

They're real `<a href>` links, so new tabs, bookmarks, crawlers and browser agents all work.

**Without a router,** that's all you need: a click loads the page.

**With a router,** pass `onNavigate`. It gets the `href` as you wrote it:

```ts
onNavigate: (href) => router.push(href),
```

It's called for plain left-clicks. Cmd-, Ctrl-, Shift- and Alt-clicks, and links to other sites, stay
the browser's.

## The open item

list-detail shows whatever `openId` says:

```ts
list.openId = "tropes"; // that item
list.openId = null;     // the list
```

A click doesn't open anything by itself: it calls `onNavigate`, and the view changes when you set
`openId`. So the URL and the screen can't disagree, and you can decline to navigate, for example to ask
about [unsaved changes](#unsaved-changes).

Set `openId` as soon as you know the URL, even when it's `null`. The first value is where the page
starts, so it doesn't move keyboard focus. If your router mounts the element as part of in-app
navigation, call `list.focus()` as well: the open item's heading takes focus once it has loaded, or
the list does. Later changes are navigation: focus goes to the item's
heading, or back to its row in the list.

If `onSave` returns an item whose id has changed, tropes calls `onNavigate` with its new URL and keeps
showing the item meanwhile.

## Without a router library

This keeps the open item in `?project=…` and handles Back and Forward:

```ts
const param = (url) => new URL(url, location.href).searchParams.get("project");

list.config = defineListDetail({
  // …
  itemHref: (id) => (id ? `?project=${encodeURIComponent(id)}` : location.pathname),
  onNavigate: (href) => {
    history.pushState(null, "", href);
    show();
  },
});

function show() {
  list.openId = param(location.href);
  shell.current = location.href; // if there's a shell
}
addEventListener("popstate", show);
show();
```

## Unsaved changes

`<trope-form>`, `<trope-wizard>`, `<trope-detail>` and `<trope-list-detail>` have a read-only `unsaved`:
whether leaving now would lose something. tropes never blocks navigation or shows a warning by itself;
your app asks.

```ts
const askToDiscard = () => confirm("Discard your changes?"); // or your own dialog; it can be async
const warn = (event) => event.preventDefault(); // the browser shows its own "Leave site?"

list.config = defineListDetail({
  // …
  edit: {
    onSave,
    confirmDiscard: askToDiscard, // the edit form's Cancel
  },
  onNavigate: async (href) => {
    if (!list.unsaved || (await askToDiscard())) navigate(href); // links inside the element
  },
  onUnsaved: (unsaved) => (unsaved ? addEventListener : removeEventListener)("beforeunload", warn), // closing the tab
});
```

- **What counts:** a visible field that differs from its starting value. Undoing a change makes `unsaved`
  false again, hidden conditional fields don't count, and a wizard covers all its steps.
- **Saving:** `unsaved` is false from when `onSubmit` or `onSave` is called, so you can navigate from
  there without asking about what was just saved. It's true again if the save fails. So closing the tab in
  the middle of a save doesn't warn.
- **`onUnsaved`** runs only when the value changes, and with `false` when the element leaves the page. Add
  `beforeunload` only while there are changes, as above: some browsers keep a page with that listener out
  of their fast Back cache.
- **Cancel:** `edit.confirmDiscard(item)` runs only if there are changes. A form's `onCancel` and a
  wizard's `onExit` are yours already, and get `unsaved` as an argument.
- **Links outside the element, and the browser's Back button,** don't go through `onNavigate`. Check
  `unsaved` in your router's own blocker.
- **`<trope-detail>`** keeps an open edit form until you show another item. If someone agrees to leave
  while editing, call `detail.controller.stopEditing()`, or the form is still there when they return.

## In React

There are two ways to use the elements. If a server draws your pages, use the [components](server.md#in-react):

```tsx
import { TropeTable } from "tropes/react";

<TropeTable config={config} items={items} />;
```

If your app only runs in the browser, you can also write the elements themselves, because React 19 sets their
properties from props. Register each one first (`defineTableElement()`). For TypeScript, import the types once,
anywhere in your app. That adds nothing to your bundle:

```ts
import type {} from "tropes/react";
```

A page with the open item in the URL:

```tsx
function Projects({ projects }) {
  const { id } = useParams();
  const navigate = useRef(null);
  navigate.current = useNavigate();
  const config = useMemo(
    () =>
      defineListDetail({
        // …
        itemHref: (id) => (id ? `/projects/${id}` : "/projects"),
        onNavigate: (href) => navigate.current(href),
      }),
    [],
  );
  return <trope-list-detail config={config} items={projects} openId={id ?? null} />;
}
```

- **Keep `config` the same object.** A new one starts the element over, which loses the search and anything
  typed. Reach things that change, like `navigate` or the newest items, through a ref. React Router's
  `useNavigate` returns a new function on every navigation unless you use a data router
  (`createBrowserRouter`), so `useMemo(…, [navigate])` isn't enough.
- **`render` returns a DOM node or text,** not a React element, so an MUI chip can't go in a cell. Return text
  or a small element, and style it.
- **Anything can go inside the shell,** an `<Outlet />` included. See [Your content](shell.md#your-content).

## The shell

Set `shell.current` whenever your app navigates, as you set `openId`, and the shell marks the current
link. Without it, the shell uses the address it was drawn at. See [Current links](shell.md#current-links).

## Search, sort and page

A table, board or list-detail keeps its own search, filters, sort and page, and forgets them when it leaves the
page. That's fine for a small list. If people should get them back with the Back button, a reload or a shared
link, let your app hold them, as it holds `openId`:

```ts
table.config = defineTable({ /* … */ onQuery: (query) => save(query) });
table.query = saved;
```

- **`onQuery(query)`** gets the whole query when someone changes part of it: `{ text, filters, sort, page }` for
  a table, and `{ text, filters }` for a board or list-detail.
- **Nothing changes until you set `query`.** With `onQuery` the table doesn't sort or filter by itself. It shows
  the query you give it, so the URL and the screen can't disagree.
- **You can answer late.** The search box keeps what's being typed, and an answer to an earlier letter doesn't
  overwrite it.
- **Every part is optional.** Leaving out `sort` means the config's. Filters and fields the config doesn't have
  are ignored, so a hand-edited URL can't break the page.
- **Without `onQuery`,** `query` only sets where the element starts.

In the URL, with React Router:

```tsx
const read = (params) => ({
  text: params.get("q") ?? "",
  filters: { room: params.get("room") ?? "" },
  sort: params.has("sort") ? { key: params.get("sort"), direction: params.get("dir") } : undefined,
  page: Number(params.get("page")),
});
const write = ({ text, filters, sort, page }) => {
  const all = { q: text, room: filters.room, sort: sort?.key, dir: sort?.direction, page: page > 1 && page };
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value));
};

function Items({ items }) {
  const [params, setParams] = useSearchParams();
  const set = useRef(null);
  set.current = setParams;
  const config = useMemo(() => defineTable({ /* … */ onQuery: (q) => set.current(write(q), { replace: true }) }), []);
  return <trope-table config={config} items={items} query={read(params)} />;
}
```

`replace` keeps each letter typed from becoming a step for the Back button. A new `query` object on every render
is fine: an equal one does nothing.

Whether an edit form is open isn't something your app can set, so reloading shows the item.
