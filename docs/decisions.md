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
