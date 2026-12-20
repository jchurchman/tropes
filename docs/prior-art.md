# Prior art

What already exists that resembles tropes, and how tropes differs. Searched 2026-12-20:
nothing matches the whole idea, but pieces of it exist.

## Auth as web components

Almost all are tied to a specific auth backend, which is the main difference from tropes
(UI only, bring your own `onSubmit`).

- **@getauthui/core** — closest in shape: Lit-based web components, declarative config
  element, React bindings. Bundles the Appwrite SDK.
  <https://socket.dev/npm/package/@getauthui/core>
- **ForgeRock / Ping Login Widget** — framework-agnostic login/registration widget, built with
  Svelte, no runtime deps. Tied to ForgeRock/Ping.
  <https://github.com/ForgeRock/forgerock-web-login-framework>
- **Hanko Elements** — web components for login/registration, passwordless-first. Tied to Hanko.
  <https://github.com/teamhanko/hanko/blob/main/frontend/elements>
- **Kong Auth Elements** — native web components for login/registration/password flows,
  configured by an options object, CustomEvent-based. Tied to Kong.
  <https://github.com/Kong/kong-auth-elements>
- **FirebaseUI for Web** — framework-agnostic core, "bring your own UI". Tied to Firebase.
  <https://github.com/firebase/FirebaseUI-Web>
- Auth0 wrote about the universal-login-as-web-component idea:
  <https://auth0.com/blog/beyond-javascript-frameworks-universal-login-web-component/>

## Headless core + UI-kit adapters (list/detail, CRUD)

All React-only.

- **Refine** — headless core with Ant Design, MUI, Mantine, Chakra integrations; List/Show/
  Edit/Create pages. The closest thing to list-detail with adapters.
  <https://refine.dev/docs/guides-concepts/general-concepts>
- **react-admin** — built on headless `ra-core`, can be paired with other UI libraries.
  <https://marmelab.com/blog/2023/11/28/using-react-admin-with-your-favorite-ui-library.html>
- **AdaptTable** — headless table engine rendered through MUI/Ant/Mantine/Chakra/shadcn.
  <https://orwa-mahmoud.github.io/adapttable/>
- **Formosaic** — one form config mapped to different component libraries, with a headless
  semantic option. <https://bghcore.github.io/formosaic/adapters/choosing.html>

## Schema-driven forms as web components

- **JSON Schema Form Element (jsfe)** — generates forms from JSON Schema as a web component;
  self-described as not for production. <https://github.com/json-schema-form-element/core>

## Takeaways

- The adapter pattern (headless core, many UI kits) is proven, but in React land.
- Auth web components exist, but each sells a backend. A backend-agnostic, UI-only one with
  good autofill/accessibility defaults looks like a real gap.
- Refine is the closest project overall; see [tropes and Refine](refine.md) for a full
  comparison and what to borrow.
