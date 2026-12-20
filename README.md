# tropes

A utility that exports multiple config-driven modules: reusable *flows* (not component
libraries) that a consuming project instantiates and configures instead of hand-building.

Modules:
- **Auth** (`tropes/auth`): sign-in, sign-up, and reset-request forms as a
  `<trope-auth>` Web Component. UI only: you supply `onSubmit`.
- **List → detail**: next.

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

## Development

```sh
npm install
npm run dev        # example page at examples/index.html
npm test
npm run typecheck
```
