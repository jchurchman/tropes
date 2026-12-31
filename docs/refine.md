# tropes and Refine

How tropes compares with Refine, the closest existing project, and what to borrow from it.
Compared on 2026-12-20 against Refine's v5 core docs (sources at the bottom). The tropes side was updated on
2026-12-31.

## In one paragraph

Refine is a React framework for data-heavy apps such as admin panels and dashboards. You
describe *resources* (products, orders) and plug in *providers*: one for your backend's data,
one for auth, one for routing. Refine then runs fetching, caching, auth redirects and CRUD
screens, drawn with Ant Design, Material UI, Chakra, Mantine or shadcn/ui. tropes sits a layer
below that. It's a set of UI flows delivered as Web Components that work in any page, with or
without a framework. It never talks to a backend: you hand it data and callbacks. It also
generates the agent side (tools, `llms.txt`) from the same config. **If you're building a React
admin panel against a REST or GraphQL API, Refine is the better tool. tropes is for dropping the
recurring flows into any site without adopting a framework or a data layer.**

## Side by side

| | Refine | tropes |
|---|---|---|
| What it is | A framework: it owns data, auth, routing and screens | A toolbox of UI flows; your app owns everything else |
| Runs in | React (with Next.js, Remix and React Router integrations) | Any page: Web Components, no framework |
| Data | Data provider with `getList`, `getOne`, `create`, `update`, `deleteOne` and more; caching and invalidation | You fetch and set `items`, or give a query function |
| Lists | `useTable`: server or client pagination, sorters, filters with operators (`eq`, `contains`, `gte`…) | list-detail and table: search, exact-match filters and sort, in the browser or at your source; client-side paging |
| Detail | `show` route per resource | `<trope-detail>`, or list-detail's own; your app owns the URL; focus handling |
| Create/edit/delete | `useForm`, `create`/`edit` routes, mutations | Edit forms in detail and list-detail, `<trope-form>` and `<trope-wizard>` to create; you save. Delete is yours |
| Auth | Auth provider (`login`, `check`, `logout`, `onError`, plus optional `register`, `forgotPassword`, `updatePassword`, `getIdentity`, `getPermissions`) and an `AuthPage` with login, register, forgotPassword and updatePassword | `<trope-auth>`: sign-in, sign-up, reset request, new password, provider buttons; you supply `onSubmit` |
| Session lifecycle | `check` on route changes, `onError` logs out on 401/403, redirects | None: UI only |
| Layout | Layout and menu built from resources; breadcrumbs | `<trope-shell>`: header, sidebar, footer from one nav config |
| Dialogs | From the UI kit | None: use your UI kit's, or native `<dialog>` |
| UI kits | Ant Design, MUI, Chakra, Mantine, shadcn/ui; headless via TanStack Table and React Hook Form | Semantic HTML today; adapter contract for others ([renderers](renderers.md)) |
| Also | Access control, i18n, notifications, realtime ("live"), audit log providers; Inferencer code generation | Agent tools and `llms.txt` from config; documented accessibility guarantees |
| Agents | None found in the core docs pages compared | First-class: `list_*`/`get_*` tools, `llms.txt`, markdown copies |

## Where Refine is ahead

- **Server-side data.** Paging can happen on the server, and filters have operators. tropes can search,
  filter and sort at the source (`filtering: "source"`), but pages in the browser and only matches exact values.
- **Mutations.** Create, edit and delete, with cache updates afterwards. tropes has the forms, but saving,
  deleting and refreshing are your app's.
- **The whole auth flow.** Refine's auth provider covers the session itself: route-change
  checks, logout on 401, redirects, the current user's identity, permissions. tropes has the screens only.
- **Breadth and maturity.** i18n, access control, realtime, audit logs, five UI kits, and code
  generation from an API (Inferencer).

## Where tropes is different (on purpose)

- **No framework, no data layer.** One `<script>` and a custom element on any site. Refine
  needs a React app and a provider for your backend before it draws anything.
- **Agents as a second audience.** The config that draws the list also defines `list_projects`
  and `get_project` tools that use the same search code, and the shell's nav becomes
  `llms.txt`. The Refine docs pages compared don't cover this.
- **Accessibility spelled out per trope.** Each page states what the markup guarantees: labels,
  `autocomplete` tokens, focus moves, `aria-sort`, `aria-current`. Refine leans on the UI kit
  for this.
- **Flows outside admin panels.** The shell, cookie consent and the docs site itself are
  general-site flows that Refine doesn't target.

## What to borrow

The proposals as they were made. 1 (apart from paging), 2 and 3 have been built since, with editing as a mode
of the detail view. 4 hasn't. Each answers one of the open questions in
[decisions](decisions.md#open-questions-for-the-refine-comparison).

1. **Server-side queries, Refine's way.** Let `items` also be a query function:
   `items: ({ text, filters, sort, page, pageSize }) => Promise<{ items, total }>`, with a
   `mode: "client" | "server"` switch like Refine's `pagination.mode`. The UI and the agent
   tools would call the same function, so agents get server-side search for free. Filter
   operators (`{ field, operator, value }`) can come later. Exact match covers the current
   cases.
2. **Finish auth's screens.** Add a `"new-password"` mode (the screen a reset link opens: new
   password plus confirm) and optional third-party sign-in buttons (`providers: [{ id, label }]`
   calling `onProvider(id)`). Keep tropes UI only: no session checks or redirects. That part of
   Refine belongs to the app.
3. **Editing as its own trope.** Refine shows how big create/edit is: forms, validation,
   mutations, optimistic updates. That's a `form` or `record` trope built on the auth module's
   field and validation core and Standard Schema, not an addition to list-detail.
4. **One place for labels.** Refine's i18n provider translates every string in one place. tropes
   takes `labels` per instance. A shared `setLabels()` / locale object would make multi-language
   sites practical.
5. **Not borrowed:** owning fetching and caching, a router provider, access control, a
   resource registry. Each one makes tropes a framework, which decision 2 rules out. Nested
   collections (X-Wing ships → pilots) follow from proposal 1. A relation is a query with a
   filter on the parent id.

## Caveats

- Compared against Refine's v5 core documentation pages listed below, not its source or a
  running app. The exact npm version and license weren't confirmed (npm blocked the fetch).
- "None found" for agents covers the pages read, not every Refine product.

## Sources

- [Refine: general concepts](https://refine.dev/core/docs/guides-concepts/general-concepts/)
- [Refine: data fetching](https://refine.dev/core/docs/guides-concepts/data-fetching/)
- [Refine: data provider interface](https://refine.dev/core/docs/guides-concepts/data-fetching/data-provider-interface/)
- [Refine: auth provider](https://refine.dev/core/docs/authentication/auth-provider/)
- [Refine: AuthPage (Ant Design)](https://refine.dev/core/docs/ui-integrations/ant-design/components/auth-page/)
- [Refine: tables](https://refine.dev/core/docs/guides-concepts/tables/)
