# tropes

Config-driven UI flows as Web Components. A trope is a pattern every app rebuilds: the sign-in
form, the list you click into, the sortable table, the header and footer.
Configure one instead of hand-building it again.

Built for people on the web first, with AI agents as a second first-class consumer: the same
config that draws the UI also produces tools and an `llms.txt` that agents can use.

| Trope | Import | What it is |
|---|---|---|
| [Auth](docs/auth.md) | `tropes/auth` | `<trope-auth>`: sign-in, sign-up, reset and new-password screens, with optional provider buttons. You supply `onSubmit`. |
| [Form](docs/form.md) | `tropes/form` | `<trope-form>`: accessible config-driven forms with an error summary, plus an agent tool. |
| [Wizard](docs/wizard.md) | `tropes/wizard` | `<trope-wizard>`: a form in steps with "Check your answers", plus one agent tool. |
| [List → detail](docs/list-detail.md) | `tropes/list-detail` | `<trope-list-detail>`: a searchable, filterable list whose rows open a detail view, plus agent tools. |
| [Detail](docs/detail.md) | `tropes/detail` | `<trope-detail>`: one item on its own page, with editing, for table and board rows to link to. |
| [Table](docs/table.md) | `tropes/table` | `<trope-table>`: sortable, searchable, paged table from the same collection config. |
| [Query](docs/query.md) | `tropes/query` | The search, filter and sort list-detail and table use, as plain functions for servers and tests. |
| [Board](docs/board.md) | `tropes/board` | `<trope-board>`: Kanban with a keyboard Move menu, drag and drop, announced moves, and a `move_card` agent tool. |
| [Shell](docs/shell.md) | `tropes/shell` | `<trope-shell>`: skip link, header, menu, sidebar and footer from one nav config, plus `llms.txt`. |
| [Command palette](docs/command.md) | `tropes/command` | ⌘K search over your app's commands in a modal, plus a `run_command` agent tool. |
| [Cookie consent](docs/consent.md) | `tropes/consent` | A banner where rejecting is as easy as accepting, a settings dialog, and Global Privacy Control honored. |

```ts
import { defineAuth, defineAuthElement } from "tropes/auth";

defineAuthElement();
document.querySelector("trope-auth").config = defineAuth({
  mode: "sign-in",
  onSubmit: async ({ email, password }) => {
    if (!(await myApi.login(email, password))) return { error: "Wrong email or password." };
  },
});
```

In TypeScript (5.4 or later), form values are typed from the fields you configure, and field keys are
checked against your item type. For React, there are components in `tropes/react` ([In React](docs/navigation.md#in-react)).

Every trope renders plain, unstyled semantic HTML into light DOM, so your CSS styles it and
password managers, screen readers and browser agents can read it. To draw a trope with another
UI kit, see [Writing a renderer](docs/renderers.md).

## What tropes doesn't include

tropes works a level above a component library: it has whole flows, not the parts they're made of. If
libraries like MUI or Ant Design already offer something as a component, tropes doesn't, and its own
web components don't support it. For example:

| Not included | Use instead |
|---|---|
| Combobox, autocomplete | A `select` field, or a text field with [`list`](docs/form.md#suggestions) suggestions |
| Dialog, "are you sure?" | Native `<dialog>` and `confirm()`, or your library's |
| Tabs, toast | Your library's |

If you use a component library, a [renderer](docs/renderers.md) can draw a trope with its parts: a
`select` field as its autocomplete, say.

Where HTML has a name or type for something, tropes uses it: a field's `type`, `autocomplete`, `pattern`
and `step` mean what they do in HTML.

## Docs

- One page per trope (linked above): quick start, options, events, styling hooks,
  accessibility, agent surface.
- [Your data](docs/data.md): how to pass data in, show loading and errors, and update it.
- [Navigation](docs/navigation.md): how to connect links and the open item to your app's URLs, with or
  without a router.
- [On a server](docs/server.md): how to draw tropes as HTML ahead of time, with `tropes/server` or in React.
- [Writing a renderer](docs/renderers.md): the adapter contract.
- [API reference](docs/reference/index.md): every exported type and option, generated from
  the source by TypeDoc. Don't edit it by hand; run `npm run docs`.
- [Decisions](docs/decisions.md): why each trope exists and what it leaves out.
- [Prior art](docs/prior-art.md): what already exists and how tropes differs; [tropes and
  Refine](docs/refine.md) compares the closest project in depth.
- **[Docs site](https://jchurchman.github.io/tropes/):** the same pages as a site built with tropes' own shell and list-detail, plus
  `llms.txt` and markdown copies for agents. `npm run site:dev` to browse; `npm run
  site:build` writes `dist-site/` (set `SITE_URL` to the address you'll host it at). Every push to
  `main` publishes it through GitHub Pages.

Status: early. Not published to npm yet, so the API can still change.

## Development

```sh
npm install
npm run dev        # examples: auth.html, form.html, list-detail.html, table.html, shell.html, wizard.html, palette.html, consent.html, board.html
npm test
npm run typecheck
npm run docs       # regenerate docs/reference
npm run build      # dist/ (git-ignored); also runs automatically before npm pack/publish
```

`npm run docs` fetches TypeDoc with its own TypeScript 6 through `npx` instead of installing it:
TypeDoc 0.28 doesn't support TypeScript 7, which the project uses. Versions are pinned in the
script so the reference stays reproducible. Switch to a normal dev dependency once TypeDoc
supports TypeScript 7.
