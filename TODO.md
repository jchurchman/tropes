# To do

From the first stress test (2026-12-20): a homebrew batch tracker built in `../tropes-lab` using
only the packed package and its docs. Numbers like F7 are entries in `../tropes-lab/FRICTION.md`.

"Confirmed" means the cause was found in `src/`. The rest is as the log reports it, so reproduce it
first. Each bug fix starts with a failing test. Record decisions in `docs/decisions.md`, and delete
items here as they land.

## 2. The app owns the data

Decided: loading and refreshing data belongs to the app, not the components. Don't document
`controller.load()` as the way to refresh.

- [ ] **Let the app hand over new items without a reset** (F7, F8, confirmed). Today the only
  documented way is to set `config` again, which remounts and loses search, filters, sort and page.
  Add a settable `items` property on table, board and list-detail:

  ```ts
  table.items = batches; // redraws; keeps search, filters, sort, page and focus
  ```

  This also covers stale board cards: the app updates its data in `onMove`, then sets
  `board.items`. No `{ item }` return value is needed.
- [ ] Decide with it:
  - How the app shows loading and failure when it does the fetching, e.g. `items` left undefined
    means loading.
  - What happens to `items` as a function. It supports server-side search
    (`filtering: "source"`), and the agent tools call it. Suggestion: keep it as a convenience.
  - What list-detail does when `onSave` returns nothing. Today it asks `items` again
    (decision 24), which does nothing useful when `items` is an array.
  - What a new `items` does while a board move is still saving.

## 3. Design changes

- [ ] **One `onNavigate` option for every trope that draws links** (F3): table, board, shell and
  list-detail. The app's router takes plain left-clicks; modified clicks and no-JavaScript still
  use the real `href`.
- [ ] **A detail view without its list** (F4). Table and board rows need one shared detail and edit
  page; the test app mounted a list-detail and hid its list. Settle focus here too (F5): not
  focusing the heading on first paint is deliberate, but it's wrong after in-app navigation.
- [ ] **Field `options: [{ value, label }]`** (F9). One field gives the stored value, the label
  shown, and the order for sorting and filters. The test app needed three fields for one stage.
  Use it in display, filters, sort, edit forms and the agent schema.
- [ ] **Unsaved changes** (F6). Expose whether a form or wizard has changes, and let the app
  intercept Cancel. The warning itself is the app's.
- [ ] **Shell: a header slot for actions** (F10), such as Sign out, a "New" button or a ⌘K trigger.
- [ ] **Shell: active links.** `aria-current="page"` and a shell-wide `isCurrent` already exist.
  Missing:
  - An optional `active` on each link that overrides the default, so "Batches" can stay
    highlighted on a batch's own page. Use `aria-current="true"` when the link is the section
    rather than the exact page.
  - Default styling for active links. tropes is documented as unstyled, so suggestion: ship it as
    an opt-in stylesheet rather than injecting it. Don't rely on color alone.

## 4. Small gaps

- [ ] Table: put `data-field` and the field type on `td`, as `th` has `data-field` (F14,
  confirmed).
- [ ] Board: wrap each `meta` value in an element; text values run together now (F15, confirmed).
- [ ] Board: support `search` and `filters`, or remove them from its type; they're accepted and
  ignored (F17).
- [ ] Board: position the Move menu, or document how; an absolute menu is clipped by the columns'
  scroll container (F16).
- [ ] Auth: accept `initialValues`, as form does (F13).
- [ ] Wizard: format dates and numbers on the review page, or accept a `format` (F18, confirmed).
- [ ] Wizard: label the first step's button "Cancel", or give it its own label (F20).
- [ ] Wizard: let a step's defaults depend on earlier answers (F12).
- [ ] Use a field's `render` for board card titles and the detail heading, as table does (F19).
- [ ] Make the detail heading level configurable, and give "not found" a heading (F21).

## 5. Types, docs and packaging

- [ ] Ship the docs in the package. `files` is only `dist`, so the README's `docs/` links are dead
  for anyone who installs it (confirmed).
- [ ] Type `onSubmit` and `onSave` values from the fields (F22).
- [ ] Type-check field keys in `columns`, `sort.key` and similar (F23).
- [ ] Document that `validate` gets number fields as strings, while `onSubmit` gets numbers (F22).

## Not doing

- Router, session check and page headers (F11): the app's job.
- Missing reference docs (F24): the files are in the lab folder, so the cause is unknown. The other
  missing pages were left out on purpose.

## Next

Round two of the stress test: repack, and build a different app in React in a new folder.
