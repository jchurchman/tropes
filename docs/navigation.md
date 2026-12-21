# Navigation

Your app owns the URL. tropes draws links, tells you when someone follows one, and shows what you say
is open. It never changes the address or listens for the Back button to decide what to show. This page
is about [list-detail](list-detail.md), [table](table.md), [board](board.md) and [shell](shell.md).

## Links

You say where each link goes:

| Trope | Option |
|---|---|
| list-detail | `itemHref: (id) => url`, with `null` for the list. Required. |
| table | `rowHref: (id) => url` |
| board | `cardHref: (id) => url` |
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
about unsaved changes.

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

## In React

```tsx
const config = defineListDetail({ /* … */ itemHref: (id) => (id ? `/projects/${id}` : "/projects") });

function Projects({ projects }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const routed = useMemo(() => ({ ...config, onNavigate: navigate }), [navigate]);
  return <trope-list-detail config={routed} items={projects} openId={id ?? null} />;
}
```

Keep `config` stable, as here: a new config object starts the element over.

## The shell

Set `shell.current` whenever your app navigates, as you set `openId`, and the shell marks the current
link. Without it, the shell uses the address it was drawn at. See [Current links](shell.md#current-links).

## What isn't in the URL

Search, filters, sort, page and whether the edit form is open stay inside the element. Reloading resets
them.
