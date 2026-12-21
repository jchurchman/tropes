# To do

From the first stress test (2026-12-20): a homebrew batch tracker built in `../tropes-lab` using
only the packed package and its docs. Numbers like F7 are entries in `../tropes-lab/FRICTION.md`.

"Confirmed" means the cause was found in `src/`. The rest is as the log reports it, so reproduce it
first. Each bug fix starts with a failing test. Record decisions in `docs/decisions.md`, and delete
items here as they land.

## 3. Design changes

- [ ] **A detail view without its list** (F4). Table and board rows need one shared detail and edit
  page; the test app mounted a list-detail and hid its list. Settle focus here too (F5): not
  focusing the heading on first paint is deliberate, but it's wrong when a router mounts the
  element as part of in-app navigation.
- [ ] **Field `options: [{ value, label }]`** (F9). One field gives the stored value, the label
  shown, and the order for sorting and filters. The test app needed three fields for one stage.
  Use it in display, filters, sort, edit forms and the agent schema.
- [ ] **Unsaved changes** (F6). Expose whether a form or wizard has changes, and let the app
  intercept Cancel. The warning itself is the app's.
- [ ] **Shell: a header slot for actions** (F10), such as Sign out, a "New" button or a ⌘K trigger.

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

## 6. Server-side rendering and static site generation

Today every trope draws itself in the browser, so a page has no content until JavaScript runs.

- [ ] **Import without a browser** (confirmed). In Node, importing auth, form, list-detail, table,
  board, shell, tabs or wizard throws "HTMLElement is not defined", because each module defines its
  element class when it loads. That also blocks the tools meant for servers: `createAgentTools` and
  `llmsTxt` can't be imported in Node. Query, consent, command, dialog and toast import fine.
- [ ] **Render to HTML on the server.** Produce each trope's markup as a string from its config and
  data: rows as real links, the open item, the shell's nav with the current page marked. Decide
  whether renderers grow a string mode or the server renderer is separate.
- [ ] **Pick up server markup in the browser.** The element should adopt the existing HTML instead
  of drawing over it, without moving focus or scroll, or at least redraw identical markup.
- [ ] **Nothing reads the browser while rendering.** The shell's default `current` reads
  `location.href`; the server has to pass it. Check for other reads of `location`, `document` and
  `navigator`.
- [ ] **Data the server rendered.** Decide how the browser gets the same `items`, `openId` and
  `current` without asking for them again (the app's job, but document a way).
- [ ] **Static site generation.** Use the docs site as the test: build one HTML page per doc that
  reads without JavaScript.

## Not doing

- Router, session check and page headers (F11): the app's job.
- Missing reference docs (F24): the files are in the lab folder, so the cause is unknown. The other
  missing pages were left out on purpose.

## Next

Round two of the stress test: repack, and build a different app in React in a new folder.
