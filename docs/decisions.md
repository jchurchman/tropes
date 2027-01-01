# Decisions

A running log of design decisions. Newest at the bottom. Each entry: what we decided, why, and
what it rules out.

## 1. One npm package, many modules

tropes ships as a single npm package whose modules are imported by subpath:
`tropes/auth`, later `tropes/list-detail`.

**Why:** the point is a toolbox of reusable *flows*, not one app. Subpath exports let a
consumer pull in only the flow they need.

## 2. Origin and scope: UI flows only

Two motivations:

- "Most apps are a list of things you click to see the details of." Refined: most apps *have*
  that feature, not that they *are* only that. So modules must embed as one piece of someone
  else's app, never assume they own the page.
- Auth forms get rebuilt over and over with minor variations.

Modules are **UI only**. They render the flow and hand results to callbacks the consumer
supplies. They never talk to a backend themselves. The auth module does not authenticate
anyone: it collects and validates credentials, then calls `onSubmit`.

**Rules out:** bundling an auth provider or data client (the thing almost every existing auth
web component does; see [prior-art.md](prior-art.md)).

## 3. Build order: auth, then list-detail

Auth has the smallest, best-understood scope, so it proves out the architecture first.
list-detail comes next; its first real consumer is a portfolio site's project list (which will
list tropes itself). X-Wing ships are a later, deeper test case (nested pilots,
cross-faction ships, domain-specific renderers).

## 4. Everything is configured by a typed config object

Each module exposes a `defineX(config)` function taking one typed object. Whether a JSON or
YAML form of the config is worth having is deferred until a couple of modules exist.

## 5. Three layers: core, renderer, delivery

- **Core:** plain TypeScript, no DOM. Config, state, validation, submit flow. Headless.
- **Renderer (adapter):** turns core state into UI. First renderer: semantic HTML. Later:
  component libraries (MUI, Ant Design, ...).
- **Delivery:** how a page loads it. First delivery: Web Components.

**Why:** the adapter pattern lets one core drive many UI kits, and keeps the logic testable
without a browser.

## 6. Deliver as Web Components first

Modules ship as custom elements (`<trope-auth>`) that work in any page, framework or not.
This matches the "micro-frontend given a config" idea. A React delivery (and with it MUI/Ant
adapters) may come later as an additional option, not a replacement.

**Rules out (for now):** framework plugins.

## 7. Render into light DOM, not Shadow DOM

The auth element renders its form as ordinary children of the element.

**Why:** password managers, browser autofill, screen readers and browser agents are most
reliable with plain light-DOM forms, and consumers can style it with ordinary CSS. Shadow DOM
encapsulation buys little for a form whose whole job is to blend into the host app.

## 8. Validation via Standard Schema

Built-in rules cover the common cases (required, email shape, password min length, confirm
match). For anything else the config accepts a schema implementing
[Standard Schema](https://standardschema.dev), so consumers can use Zod, Valibot, ArkType or
any compliant library without tropes depending on one. The spec's interface is copied in
(as the spec intends), so this adds no runtime dependency.

## 9. Agents: good markup, no agent surface for auth

Auth has no agent-facing API: it's UI only, and agents authenticate with keys/tokens, not
forms. The agent-web concern shows up as markup quality: real `<label>`s, correct
`autocomplete` tokens (`username`, `email`, `current-password`, `new-password`), `aria-invalid`
and described-by error text. list-detail is where an explicit agent surface (typed list/get
operations derived from config) gets revisited.

## 10. Name: tropes

Renamed from the working title generic-app. A trope is a pattern that keeps recurring; each
module is one UI trope (the auth trope, the list-detail trope). Imports read as
`tropes/auth`. Custom elements, events and CSS classes use the singular `trope-` prefix
(`<trope-auth>`, `trope-auth:success`, `.trope-auth__field`). Runner-up: dryui.
`tropes` was unclaimed on npm as of 2026-12-20; nothing reserves it until first publish.

## 11. list-detail config is mostly data

`defineListDetail` takes field definitions (`key`, `label`, `type`, optional `description`)
and refers to them by key everywhere else (`list.title`, `list.filters`, `detail.fields`...).
Only `items` (a loader) and a field's optional `value` are functions. Unknown keys throw at
setup with a clear message.

**Why:** keys-as-data keeps most of the config serializable, which is what the JSON/YAML
question (decision 4) and the agent surface both need. Field `type` (text, longtext, number,
date, url, image, tags, boolean) drives both how a value renders and its JSON Schema.

## 12. One query function for people and agents

Search, filtering and sorting live in `queryItems`, used by both the UI controller and the agent
tools. A person filtering by "TypeScript" and an agent calling `list_projects({stack:
"TypeScript"})` get the same answer by construction. v1 loads all items and works in memory;
server-side paging/filtering is a later option.

## 13. The open item lives in the URL, rows are real links

*Amended by 33: the app owns the URL.* Rows are `<a href>` links, so
they open in new tabs, can be bookmarked and shared, and are followable by crawlers and
browser agents; plain left-clicks go to the app's router.
Focus moves to the detail heading on open and back to the row on close.

## 14. Agent surface: generated tool definitions, no server

`createAgentTools(config)` returns `list_<plural>` and `get_<singular>` tool definitions
(name, description, JSON Schema input; MCP's shape) plus a `call(name, args)` handler. List
results carry `facets` (valid filter values) so an agent can discover what to filter by.
Tropes stays UI only: the consumer exposes these through whatever they run (an MCP server, an
API route, an in-app chat). Exposing them as an MCP server or WebMCP-style in-page tools is a
possible later module.

## Open questions (for the Refine comparison)

Compared in [tropes and Refine](refine.md#what-to-borrow), which proposes an answer to each.

- Paging and server-side search: when the list is too big to load whole, does `items` become
  a `query(params)` function the core calls, as Refine's data providers do?
- Actions on items (create, edit, delete) — Refine's core strength. In scope, or a separate
  trope?
- Nested and related collections (the X-Wing ships → pilots case).
- Side-by-side vs replace layout: currently the detail replaces the list; a two-pane layout is
  CSS-only today but might want first-class support.
- Should the detail emit JSON-LD (schema.org) for search engines and agents that read pages?

## 15. A shared collection base

Name, description, items, id, fields, search and filters form a `CollectionConfig` in
`src/shared/collection.ts`. list-detail and table each extend it with their own view options,
so one collection can be shown both ways and handed to agents once
(`examples/projects.ts` does exactly that). Search and filters therefore moved from
list-detail's `list` block to the top level. Value rendering (`trope-value__*` classes), the
search/filter controls, the query function and the agent tools are all shared.

## 16. Table: worth a trope; what it adds over `<table>`

HTML has tables, but not sorting, searching, filtering, paging or the accessibility wiring
around them. `<trope-table>` renders a real `<table>` with a `<caption>`, `scope`d column
headers, a row header per row (optionally a link, e.g. to the item's list-detail page),
sortable headers as buttons with `aria-sort`, a keyboard-scrollable labelled region for wide
tables, and a labelled pager. Its agent tools come from the same collection; list results
carry the table's columns.

Not in v1: column resizing/reordering, row selection, inline editing, sticky headers (CSS),
virtualized rendering, sort/page in the URL.

## 17. Header, footer and sidebar are one trope: the shell

`<header>`, `<footer>`, `<aside>` and `<nav>` already exist, so a trope per tag would add
nothing. What does repeat on every site is the wiring between them, all driven by the same
list of links: a skip link to `<main>`, brand + primary nav with a small-screen menu button
(`aria-expanded`, `aria-controls`, Escape closes and returns focus), an optional sidebar of
grouped section links (native `<details>`), footer link groups (defaulting to the primary
nav), three distinctly labelled `<nav>`s, and `aria-current="page"` on every link to the
current page. `<trope-shell>` wraps the content you put inside it in `<main>` and draws the
rest around it; layout and the breakpoint stay in your CSS (`data-menu="open"` on the header).

Agent surface: `llmsTxt(config, baseUrl)` turns the same nav into an
[llms.txt](https://llmstxt.org) file for the site.

Not in v1: dropdown submenus, sticky/hiding headers (CSS), theme/dark-mode toggles.

## 18. Modal: thin, awaitable, on native `<dialog>`

**Replaced by 42:** tropes no longer includes this.

`<dialog>` with `showModal()` already does the hard parts (focus containment, Escape, inert
background, top layer), so tropes doesn't rebuild them and doesn't ship a `<trope-dialog>`
element: native `<dialog>` is already declarative. What repeats in every app is the
imperative flow around it, so `tropes/dialog` exports awaitable functions:
`openDialog({ title, body, actions, dismissValue })` resolves with the chosen action's value;
`confirm` resolves a boolean, `alert` resolves when closed, `prompt` resolves a string or
`null` and can validate before closing. Each wires `aria-labelledby`/`aria-describedby`,
picks safe initial focus (Cancel for destructive confirms, the field for prompts), makes only
the primary action a submit button so Enter picks it, closes on a backdrop click (not on the
dialog's own padding) when dismissable, returns focus to the opener, and removes itself.

No agent surface: a dialog is a moment in a human flow. Browser agents get a real modal
`<dialog>` with a labelled title and buttons.

## 19. The docs site is built with tropes

`site/` renders the repo's markdown (README, `docs/`, the generated reference) as a single
page: `<trope-shell>` for the header, sidebar and footer, `<trope-list-detail>` with one item
per doc page. The list view is the docs index, with search and a section filter for free.
Building it drove three list-detail additions that any content site needs: a field `render`
hook, `detail.body` for unlabelled main content, and dropping one item's `#anchor` when moving
to another. `marked` turns markdown into HTML; links between docs become `?page=` links, and
headings get GitHub-style ids so the same `#anchors` work on GitHub and on the site.

For agents, the build also writes `llms.txt` and a plain-markdown copy of every page under
`md/`, with links rewritten between the copies. Set `SITE_URL` when building for a real host;
it defaults to the local preview address.

## 20. What we're taking from the Refine comparison

Decided after [tropes and Refine](refine.md):

- **Yes: more auth screens.** A set-a-new-password screen (what a reset link opens) and
  optional third-party sign-in buttons. Session handling stays with the app.
- **Yes: a form trope.** General-purpose, config-driven forms, with accessibility as the main
  point. Big; designed before it's built. Editing an item could become a mode of
  list-detail's detail view.
- **Narrowly: query functions.** `items` stays an array or a function returning an array. How
  much of the query (search, filters, sort) that function receives is still open.
- **No: routing, data fetching, access control.** Confirms decision 2: tropes is UI only.
- Shared labels / i18n: not decided.

## 21. Form: accessibility is the feature

**Changed by 42:** the combobox is gone, and `kind` is now `type`.

`tropes/form` builds forms from a list of typed fields (text kinds, number, date, select,
radio, checkboxes, checkbox, combobox), with groups and conditional fields. What it
guarantees is the reason it exists: real labels, fieldsets for groups, hints and errors linked
with `aria-describedby`, optional fields marked in words, an error summary that takes focus and
links to each field (the GOV.UK Design System pattern), no positive `tabindex`, a submit button
that's never disabled, and hidden conditional fields made `inert` so page CSS can't make them
focusable. Number fields are text inputs with a numeric keyboard, not `type=number`.

The combobox follows the ARIA combobox-with-listbox pattern: focus stays in the input,
`aria-activedescendant` names the highlighted option, the match count is announced.

Agent surface: `createFormTool(config)` gives a `submit_<name>` tool whose schema comes from the
fields and whose calls run the same validation and `onSubmit` as a person's submit.

Next: auth gets rebuilt on the form core, which also brings the new-password screen and
sign-in provider buttons (decision 20).

## 22. Search and filtering: built in, and a standalone utility

The search/filter/sort function list-detail and table share is also exported on its own as
`tropes/query` (`searchItems`, `filterValues`), so the same matching can run in a consumer's
query function or on a server. When `items` is a function it receives the current query, and
`filtering: "local" | "source"` says whether tropes applies it or trusts the result as already
filtered. In "source" mode a changed query is a new request (typing debounced), stale answers
are ignored, and filter choices come from the unfiltered list. No paging at the source yet.

## 23. Auth is a preset of the form trope

`authForm(config)` turns an auth config into a form config, and `<trope-auth>` draws it with the
form trope's renderer. Auth therefore shares the form's validation, error summary (replacing
auth's old "focus the first bad field"), messages and CSS hooks; its own renderer and core are
gone. Added with the move: a `"new-password"` mode (the page a reset link opens) and optional
provider buttons (`providers`, `onProvider`), per decision 20. The email field now uses
`autocomplete="username"`, since it is the account name, so password managers pair it with the
password.

## 24. Editing is a mode of list-detail's detail view

`edit: { onSave, fields?, schema? }` adds an Edit button that swaps the detail's fields for a
form-trope form prefilled with the item. tropes doesn't save: `onSave` returns errors (shown in
the form), `{ item }` (shown at once), or nothing (tropes asks `items` again if it's a function;
otherwise the app sets new items, decision 32). Default fields come
from the field types; the title is included and the id never is. Focus goes to the first field
on open and back to the Edit button on cancel or save, with "Saved." announced. Edit mode stays
out of the URL (no new routing).

Found while building it: errors from `onSubmit` or a schema were cleared when the field lost
focus, because blur re-ran only the built-in checks, and a failed submit moves focus to the
error summary. Such errors now stay until that field's value changes. Errors for fields a form
doesn't show are moved into the summary instead of dropped.

## 25. Tabs: progressive, one tab stop

**Replaced by 42:** tropes no longer includes this.

There's no native tabs element, and the keyboard model (roving tabindex, arrows, Home/End,
automatic vs manual activation) is easy to get wrong, so it earns a trope. `<trope-tabs>` builds
from children marked `data-tab` (or holding a heading), so without JavaScript the page is plain
sections. Panels are focusable so the open panel is the next Tab stop. Authored sections move
into their panels at once; only function content is lazy. No URL state (no routing).

## 26. Toasts: announced text, pausable time, no focus theft

**Replaced by 42:** tropes no longer includes this.

`toast(message, options)` returns a promise of how it closed. The visible stack is not a live
region; only message text goes into pre-existing hidden live regions (polite for info/success,
assertive for errors), so screen readers hear the message without the buttons. Countdowns pause
on hover, focus and hidden pages; errors and action toasts persist (WCAG 2.2.1). Toasts never
take focus; if one closes while focused, focus returns to where it came from. No keyboard
shortcut by default: browser and OS shortcuts collide too easily; the region is last in the tab
order and a named landmark.

## 27. Wizard: steps of forms, with a review page

`<trope-wizard>` runs a list of steps, each a form-trope form, then "Check your answers" (the
GOV.UK pattern) with a Change button per answer. Continue validates the step; Back keeps input
unchecked; conditional steps follow saved answers. The final `onSubmit` gets the shown steps'
answers once; its errors reopen the step holding the first bad field, shown through a new form
controller method, `showErrors`, which fills the summary as a failed submit would. Focus goes to
the step heading (which includes "Step n of m") on every change. Agents get the whole wizard as
one `submit_<name>` tool: steps are for people. No URL state.

## 28. Command palette: a modal over the combobox, and a tool list

`setupCommandPalette` puts a labelled search box in a native modal `<dialog>` and drives it with
the form's combobox in a new inline mode (list always open, best match highlighted so Enter
runs it, Escape left to the dialog). Opened by ⌘K/Ctrl+K and by visible trigger buttons, because
a shortcut alone isn't discoverable. Focus returns where it was unless the command moved it.
The same commands become one `run_command` agent tool whose enum is the commands available
right now (`when()`).

## 29. Cookie consent: privacy-first defaults, GOV.UK pattern

`setupConsent` shows a banner first in the page (not modal, no focus on load) with equally
weighted accept and reject buttons and a "Choose" dialog per category. Optional categories are
off until someone says yes; a Global Privacy Control signal counts as a rejection with no banner.
After a choice, a confirmation replaces the banner and takes focus. The choice carries a
version so changed categories ask again; the app stores it (see 33). tropes
reports consent (`onChange`, `has()`) and doesn't load or block scripts itself. No agent
surface: consent is the person's to give.

## 30. Board: the Move menu is the primary way to move

`<trope-board>` builds on the collection config with columns and an `onMove` that saves. Every
card has a Move menu button (the ARIA menu button pattern: move to another column, up, down, top,
bottom), so moving works by keyboard, screen reader and touch; native drag and drop is an extra
for mice. Moves are optimistic and undone if `onMove` fails, announced from a live region either
way, and focus follows the card. WIP limits are shown, not enforced. Agents get list/get plus
`move_<singular>`, through the same `onMove`.

## 31. A failed board move undoes only itself

Each move that hasn't been saved yet remembers where its card came from. If its save fails, that card
goes back beside its old neighbours, and every other move stands. When one card is moved twice before
the first save settles, the later move wins: if the first fails, nothing changes on screen and nothing
is announced; if both fail, the card goes back to the last place that was saved.

Found in the first stress test, along with two smaller fixes: an edit form's prefill follows the form
field's kind, not the item field's type, and visually hidden text sits in a positioned wrapper
(`hiddenText`) so it can't widen the page from inside a scroll container.

## 32. The app owns the data

Table, list-detail and board take their data through an `items` property, with `undefined` meaning
loading, and an `error` property for a message. Data goes in as properties, changes come out through
callbacks, and tropes never changes what it's given. A property rather than a `setItems()` method,
because frameworks set properties on elements declaratively, while a method needs a ref.

New items redraw in place and keep search, filters, sort, page, focus, the open item and an open edit
form; the board waits for an open Move menu or a drag to finish. The same array again does nothing, so
a change means a new array. While a board move is being saved, its card stays where it was put; once
saved, it stands until the next items; if it fails, the card goes where the newest items have it.

`items` in the config stays, for fixed data, for `filtering: "source"` and for the agent tools (which
now refuse to be made without it). Setting `config` still starts the element over. The controllers'
`load()` is internal and not the way to refresh.

## 33. The app owns routing and saved choices

tropes no longer writes the URL or `localStorage`; it did in two places.

**Navigation.** list-detail's `routing`, `param`, `createRouter` and `trope-list-detail:select` are
gone. The app passes `itemHref` for links and sets `openId`. Table, board, shell and list-detail share
one `onNavigate(href)`, called on plain left-clicks within the site; without it, links are ordinary
links. A click never opens an item by itself, so the URL and the screen can't disagree and the app can
decline. The first `openId` doesn't move focus, unless someone followed one of the element's links to
get there; later ones do.

The shell's `refresh()` and its Back and Forward listener are gone too: the app sets `current`, as it
sets `openId`, and the shell reads the address only when `current` was never set. Each link can have
`active(current)` to mark its section with `aria-current="true"`, and `tropes/shell/current.css` is
opt-in styling for both states, in a cascade layer and not by color alone.

**Consent.** `storage`, `localStorageConsent`, `get()` and `reset()` are gone. The app passes `choice`
(`undefined` while loading, `null` for none) and saves what `onChange` gives it. Forgetting to save
fails safely: the banner returns and optional cookies stay off. A Global Privacy Control rejection is
reported once, so an app that clears the choice when saving fails doesn't loop.

Search, filters, sort, page and edit mode stay inside the elements until an app needs them outside.

## 34. One item on its own: `<trope-detail>`

Table and board rows needed a shared page for one item; the stress test mounted a list-detail and hid
its list. `<trope-detail>` takes the same collection config plus a `title`, and one `item` property
(`undefined` loading, `null` missing) rather than `items` and an id, since a detail page usually
fetches one record. list-detail's detail view is now the same code (`detailView`), so they can't
drift.

Focus is the app's call: drawing never moves it, because the element can't tell a fresh page load from
a router mounting it, and `focus()` (the element's own method) moves it to the heading, now or once the
item arrives. list-detail has it too, which replaced the rule that a link followed before the first
`openId` moved focus. The heading level is configurable (`heading`), "doesn't exist" is a heading, and
the heading uses the title field's `render`.

## 35. A field lists its options once

One field can say which values it holds, what to call each, and in what order: `options` on the field.
Display, sorting, filters, search, the default edit form, board columns and the agent schema all read it.
The stress test needed three fields for one brewing stage, and agents saw all three.

Filters offer every option, not just those in the data, so the dropdown doesn't change as items do.
Values that aren't listed still show, filter, sort (after the listed ones) and survive an edit, so one bad
record can't break a page or be changed by accident. There's no `compare` function: the options' order
covers the known cases.

## 36. tropes knows about unsaved changes; the app warns

Only tropes can tell whether a form, wizard or edit form has changes, so its elements say so (`unsaved`,
`onUnsaved`). What to do about it is routing, which the app owns (decision 33): there's no `beforeunload`
listener and no built-in warning. The one step the app couldn't reach was Cancel in edit mode, so that got
`confirmDiscard`.

`unsaved` turns false when the save starts, not when it finishes. Apps navigate inside `onSubmit` and
`onSave`, and their own guard would otherwise ask about something just saved. The cost is no warning when
the tab is closed mid-save.

`<trope-detail>` used to keep an open edit form when the app showed a different item, so one item's values
could be saved onto another. Now a different id ends editing.

## 37. Header actions are the app's own markup

A shell needs somewhere for Sign out, a "New" button or a palette trigger. Direct children marked
`slot="actions"` go in the header, after the nav, instead of in `<main>`. The attribute is the standard one
for this, though without a shadow root it's the shell that moves them.

They aren't config (`actions: [{ label, onClick }]`) because that would soon need icons, badges, disabled
states, menus, and a way to reach the button for the palette. Nav stays config: its links have one shape,
and agents read the same list. Actions sit outside the small-screen menu, so they're always in view.

## 38. A filtered board still knows every card

The board accepted `search` and `filters` from the collection config and ignored them. Now it draws the
same controls as the table. They only hide cards: the state's `columns` stay whole, and renderers ask
`visible(column)` what to draw. Moves, `onMove`'s neighbours, WIP limits and announced positions all use
the whole column, because an order saved from a filtered view would otherwise be wrong for everyone else.

That needs every card, so `filtering: "source"` with `search` or `filters` throws instead of guessing.

The Move menu is a native popover placed by tropes. This is the one place we set a position, since only
the top layer escapes a scroll container and a popover's default place is the middle of the window. CSS
anchor positioning would do it without script, but it's newer than popovers and would leave people on
slightly older browsers with a menu in the wrong place.

## 39. Wizard suggestions become answers on Continue

A step's `defaults` fill fields nobody has answered. The question was when a suggestion turns into an
answer: Continue does it, since the person has seen it and moved on. Before that, Back drops untouched
suggestions, because going back to change the answer they came from is the usual reason to press it.

`format` is on the wizard, not on the fields: fields are shared with plain forms, which have no review
page and would silently ignore it.

After Change, Back returns to the review without the change. It used to go to the previous step, or from
the first step out of the wizard. An answer whose field has been hidden is dropped when its step is
continued, so the review and `onSubmit` hold only what the form showed.

## 40. The app names a stored combobox value

**Replaced by 42:** forms no longer have a combobox. The part about auth still holds.

A combobox that looks its options up can't know the label of a value it starts with, and used to reject
it. `labelFor(value)` on the field supplies the label. The alternative, `{ value, label }` in
`initialValues`, would make one kind of field's values a different shape, and doesn't fit editing, where
the item holds only the id.

The value a form opens with is accepted unchecked, with or without `labelFor`: it's the app's own data,
and blocking a save over a field nobody touched helps no one. A fixed list still checks it, since there
the form does know every option.

Auth's `initialValues` leaves passwords out of its type and throws if given one, so nobody prefills
one by passing along everything a form returned.

## 41. Types come from the config, and computed fields are listed

`defineForm`, `defineWizard` and `defineEdit` infer their values from the fields as written. A form's
fields already say everything a type would, so writing one by hand would only let the two drift apart.
`defineEdit` is separate because TypeScript can't infer the fields of `defineDetail<Batch>({ ... })` once
one type argument is written out.

Field keys are the item's own properties plus the names in a second type argument, `<Batch, "age">`. The
keys could have been inferred from `fields` instead, but that stops working when an item type is written,
or when a collection is annotated and shared, which is how most configs are written. It also wouldn't
catch a typo in `fields`. The runtime checks stay for JavaScript.

`validate` and `showWhen` used to get a number field as text once someone had typed in it, and as a number
before. They now always get what `onSubmit` would.

## 42. Nothing a component library already offers, and native names for the rest

tropes is the level above components. MUI and Ant Design both have an autocomplete, tabs, a modal and
toasts, so keeping our own meant recreating parts people already have. The combobox field, `tropes/tabs`,
`tropes/toast` and `tropes/dialog` are removed. Table, form, wizard and shell overlap with parts of those
libraries, but stay: each is a whole flow driven by one config, with agent tools. The command palette
keeps a private combobox, since neither library lists a palette.

The cost is that `<trope-form>` can't search a server for options as someone types. A fixed list is a
`select`, and free text with suggestions uses a native `<datalist>`.

Where HTML has a name or type for something, configs use it: `type` instead of `kind`, attributes taken
from TypeScript's own `HTMLInputElement`, `legend` for a group, and `ValidityState` names for messages. It's
less to learn, and typos in things like `autocomplete` don't compile. There are deliberate exceptions:

- `min`, `max` and `step` are numbers on a number field, where the DOM has text.
- Without a `step`, any number is accepted. HTML's default of 1 refuses decimals, which surprises people.
- `list` holds the suggestions themselves, not the id of a `<datalist>`.
- A checkbox with `options` is a group, which HTML has no element for.
- Item field types like `longtext` and `tags` stay, because they say how a value is shown, not typed in.

## 43. Importing never needs a browser

Elements extend `BaseElement`: `HTMLElement`, or an empty class where there isn't one. The alternative was
a separate entry point for servers, but then a config file shared by the page and the server would need
two versions. Registering an element does nothing without a browser, for the same reason.

The build adds `.js` to the relative imports in the type files. Without it, a TypeScript project using
Node's module rules (`NodeNext`) silently gets `any` for everything tropes exports.

## 44. The shell carries out its children's changes

From the React stress test. The shell moves its children into `<main>`, but frameworks go on calling
`removeChild` and `insertBefore` on the shell. So React crashed on the first page change with an `<Outlet />`
directly inside it. The shell now overrides those two, `appendChild` and `replaceChild`, and applies them where
the children went, in the order the page has them.

The alternatives were to document a permanent wrapper, which every React app would have to know about, or to
stop moving children and have each app write its own `<main>`. A shadow root with slots would do this natively,
but decision 5's light DOM matters more: page CSS, crawlers and agents all see one document.

Shell renderers now return their `main` and `actions` elements.

## 45. The parent holds the query

A table lost its search, sort and page whenever a router took it off the page. Holding that state isn't the
table's job, so with `onQuery` in the config, it doesn't: a change is only reported, and shows once the app sets
`query`. It's how `openId` works (decision 33). Boards and list-detail do the same with their search and filters.

Without `onQuery` the element looks after itself, like an uncontrolled input. Otherwise the simplest table
would need wiring before its headers did anything.

An app may answer late, with someone still typing. The element remembers what it has reported and not had an
answer to, so an old answer is shown but doesn't overwrite the search box, and a real Back does. Writing to
the URL stays with the app: tropes has no opinion on parameter names.

## 46. A typo is an error, not a quiet default

`requird: true` made a field optional, and `v.categry === "x"` hid one for good. Unknown options are now type
errors and throw at setup, as a bad column key always has. The types need a helper (`KnownOptions`) because
TypeScript doesn't look for extra properties in a type it's inferring.

`showWhen` can't be typed: its argument depends on the array it's written in. So callbacks get their values
through a proxy that notices unknown names. It throws at setup, and only logs afterwards, when someone is
already filling in the form. Extra `initialValues` in a variable stay allowed, so an app can pass a whole record.

## 47. Edit fields are the item's, or say they aren't

A misspelled name in `edit.fields` opened empty and saved under the wrong key. Names now have to be one of the
collection's fields. Fields that aren't on the item are legitimate (a reason for the change, say), so they're
marked `formOnly: true` where they're written.

`defineDetail` and `defineListDetail` infer the edit form's values themselves, which also works with a shared
collection spread in. `defineEdit` stays for configs with written type arguments, where nothing is inferred.

## 48. React gets types, not a package

`tropes/react` declares the elements for JSX and holds no code. React 19 sets properties and custom events by
itself, so wrapper components would add nothing. `@types/react` is a dev dependency so our typecheck covers the
file. Apps that don't import it never need React's types.

A new config with unsaved changes still starts the element over, but warns in the console: comparing configs to
guess whether one really changed can't work, because they're full of functions.

## 49. Servers draw with the browser's renderers

`tropes/server` runs the ordinary renderers against a stand-in for `document` and reads the result back as HTML.
Separate renderers that return strings would be simpler to run, but every trope would be drawn in two places, and
people's own renderers and `render` functions wouldn't work on a server at all. A test draws each trope both ways
and compares them.

The stand-in is ours, and has only what building elements needs. happy-dom or linkedom would do more, but tropes has no
dependencies. It takes the global `document`'s place while drawing. That's safe because drawing never waits, so
nothing else runs meanwhile. For the same reason, items have to be passed in.

## 50. The browser draws over the server's HTML

An element given its `config` draws itself as always, removes the server's markup in the same step, and carries over what
someone did there first. Attaching to the existing nodes instead would save a little work, but every renderer,
custom ones included, would need a second way to start, and any difference between server and browser would become a
bug. Drawing again makes differences harmless, such as dates in another language.

The shell is the exception: the content in its `<main>` is the page's own, so that moves. Tropes in it used to start
over when moved, so a new shell config emptied a half-filled form. Now they don't notice.

## 51. React gets components after all

Changes 48. When React 19 takes over a server's HTML, it sets no properties on custom elements and attaches none of
their events, so a server-rendered `<trope-table>` stayed empty for good. `tropes/react` now has a thin component for each
element, which sets them itself. The JSX types stay, for apps that only run in the browser.

React has to find the shell's children where it left them, but a server puts a header around them. Unwrapping them
before React starts would make the header flash. So until it has a `config`, the shell reports the page's children as
its own through `firstChild`, while the header stays on screen.

Bundlers load a version without the server code for browsers, through the `browser` condition in `package.json`.

## 52. The docs site has an address for every page

Changes part of 19. Each doc is an HTML file of its own, drawn by the build with `tropes/server`, and reads without
JavaScript. Old `?page=` links lead to the new addresses.
