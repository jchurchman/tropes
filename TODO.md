# To do

From the first stress test (2026-12-20): a homebrew batch tracker built in `../tropes-lab` using
only the packed package and its docs. Numbers like F7 are entries in `../tropes-lab/FRICTION.md`.

"Confirmed" means the cause was found in `src/`. The rest is as the log reports it, so reproduce it
first. Each bug fix starts with a failing test. Record decisions in `docs/decisions.md`, and delete
items here as they land.

## Order

1. Import without a browser (the first item in section 6).
2. Stress test, round two: repack, and build a different app in React in a new folder.
3. The rest of section 6. It comes after the stress test, which may change the renderers.

## 6. Server-side rendering and static site generation

Today every trope draws itself in the browser, so a page has no content until JavaScript runs.

- [ ] **Import without a browser** (confirmed). In Node, importing auth, form, list-detail, table,
  board, shell or wizard throws "HTMLElement is not defined", because each module defines its
  element class when it loads. That also blocks the tools meant for servers: `createAgentTools` and
  `llmsTxt` can't be imported in Node. Query, consent and command import fine.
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
