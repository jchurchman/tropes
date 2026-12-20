# tropes

A utility that exports multiple config-driven modules: reusable *flows* (not component
libraries) that a consuming project instantiates and configures instead of hand-building.

Modules:
- **Auth** (`tropes/auth`): sign-in, sign-up, and reset-request forms as a
  `<trope-auth>` Web Component. UI only: you supply `onSubmit`.
- **List → detail** (`tropes/list-detail`): a searchable, filterable list whose rows open a
  detail view, as a `<trope-list-detail>` Web Component, plus agent tool definitions generated
  from the same config.
- **Table** (`tropes/table`): a sortable, searchable, paged `<trope-table>` built on the same
  collection config as list-detail, so one collection can be shown both ways.
- **Shell** (`tropes/shell`): skip link, header with nav and menu button, optional sidebar,
  and footer around your page content, from one nav config, plus an `llms.txt` for agents.
- **Dialog** (`tropes/dialog`): `await confirm(...)`, `alert(...)`, `prompt(...)` and
  `openDialog(...)` on native `<dialog>`.

Built for humans on the web first, with AI agents as a second first-class consumer.
See [docs/decisions.md](docs/decisions.md) and [docs/prior-art.md](docs/prior-art.md).

Status: early. Local only (no remote yet).

## Auth

```ts
import { defineAuth, defineAuthElement } from "tropes/auth";

defineAuthElement(); // registers <trope-auth>

document.querySelector("trope-auth").config = defineAuth({
  mode: "sign-in",              // "sign-in" | "sign-up" | "reset"
  identifier: "email",          // or "username"
  rememberMe: true,
  links: { forgotPassword: "/reset", signUp: "/join" },
  onSubmit: async ({ email, password }) => {
    const ok = await myApi.login(email, password);
    if (!ok) return { error: "Wrong email or password." };
  },
});
```

- Returning `{ error, fieldErrors }` from `onSubmit` shows those errors; throwing shows a
  generic message.
- `schema` accepts any [Standard Schema](https://standardschema.dev) (Zod, Valibot, ArkType…)
  for extra rules.
- Renders plain, unstyled semantic HTML in light DOM; style it with the `trope-auth*` classes.
- The element fires `trope-auth:success` and `trope-auth:error` after each submit.

## List → detail

```ts
import { createAgentTools, defineListDetail, defineListDetailElement } from "tropes/list-detail";

const projects = defineListDetail({
  name: { singular: "project" },
  items: () => fetch("/projects.json").then((r) => r.json()),
  id: "slug",
  fields: [
    { key: "slug" },
    { key: "name" },
    { key: "summary" },
    { key: "started", type: "date" },
    { key: "stack", type: "tags" },
  ],
  list: { title: "name", subtitle: "summary", search: ["name"], filters: ["stack"] },
});

defineListDetailElement(); // registers <trope-list-detail>
document.querySelector("trope-list-detail").config = projects;

// For agents: list_projects / get_project definitions and a handler, from the same config.
const { tools, call } = createAgentTools(projects);
```

- The open item lives in the URL (`?project=tropes`), so details can be linked and shared.
- Rows are real links; style everything with the `trope-ld*` classes.
- Fires `trope-list-detail:select` when the open item changes.

## Development

```sh
npm install
npm run dev        # examples: auth.html, list-detail.html, table.html, shell.html, dialog.html
npm test
npm run typecheck
```
