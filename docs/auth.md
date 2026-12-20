# Auth

`tropes/auth` · `<trope-auth>`

Sign-in, sign-up and password-reset forms. Tropes draws the form and validates it; you supply
`onSubmit` and talk to your own backend. Nothing here authenticates anyone.

**Use it** when you'd otherwise hand-build the same email/password form again.
**Skip it** if your auth provider already renders its own hosted login page.

## Quick start

```ts
import { defineAuth, defineAuthElement } from "tropes/auth";

defineAuthElement(); // registers <trope-auth>

document.querySelector("trope-auth").config = defineAuth({
  mode: "sign-in",
  rememberMe: true,
  links: { forgotPassword: "/reset", signUp: "/join" },
  onSubmit: async ({ email, password, rememberMe }) => {
    const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ email, password, rememberMe }) });
    if (res.status === 401) return { error: "Wrong email or password." };
    if (!res.ok) throw new Error("login failed"); // shows the generic message
    location.assign("/");
  },
});
```

```html
<trope-auth></trope-auth>
```

## Modes and fields

| `mode` | Fields | Submit label |
|---|---|---|
| `"sign-in"` | identifier, password, remember me (if `rememberMe: true`) | Sign in |
| `"sign-up"` | identifier, password (min length), confirm password (unless `confirmPassword: false`) | Create account |
| `"reset"` | identifier | Send reset link |

The identifier is an email field by default; `identifier: "username"` makes it a text field.
`onSubmit` receives only the fields the mode shows, keyed by name: `email` or `username`,
`password`, `confirmPassword`, `rememberMe`.

## Validation

Built-in rules, checked in order per field: required, email shape, minimum length (sign-up
password, default 8, `password.minLength` to change), and confirm matches password.

For anything else, pass `schema`: any [Standard Schema](https://standardschema.dev) (Zod,
Valibot, ArkType…). It runs after the built-in rules pass, on all values at once. Issues
whose path starts with a field name show on that field; the rest show above the form.

```ts
import { z } from "zod";

defineAuth({
  mode: "sign-up",
  schema: z.object({ email: z.string().endsWith("@acme.com", "Use your Acme email.") }),
  onSubmit,
});
```

**Server errors:** return `{ error }` for a message above the form, `{ fieldErrors: { email:
"Already registered." } }` for field messages, or both. Throwing shows `messages.submitFailed`.

**When errors appear:** a field is checked when you leave it (if it isn't empty) and on submit.
Once a field shows an error, it re-checks as you type, so the error clears the moment it's
fixed. Changing the password re-checks the confirm field.

## Events

Both bubble and are composed. `event.detail.state` is the full form state.

| Event | When |
|---|---|
| `trope-auth:success` | `onSubmit` finished without returning errors or throwing |
| `trope-auth:error` | a submit attempt failed validation, returned errors, or threw |

## Styling hooks

Rendered into light DOM, unstyled. Style with:

| Selector | What |
|---|---|
| `.trope-auth` | the `<form>`; `data-mode` is the mode |
| `.trope-auth__field`, `--email` / `--text` / `--password` / `--checkbox` | each field wrapper |
| `.trope-auth__error` | a field's error text |
| `.trope-auth__form-error` | the message above the form |
| `.trope-auth__submit` | the submit button |
| `.trope-auth__links` | the `<ul>` of links under the form |
| `input[aria-invalid="true"]` | a field showing an error |
| `form[aria-busy="true"]` | while `onSubmit` is running |

## Accessibility

- Every input has a real `<label>`; checkboxes put the label after the box.
- `autocomplete` is set for you: `email`/`username`, `current-password` on sign-in,
  `new-password` on sign-up. Password managers and browser agents rely on these.
- Field errors set `aria-invalid` and are linked with `aria-describedby`.
- Form errors are in a `role="alert"` region, so they're announced.
- On a failed submit, focus moves to the first field with an error.
- The submit button is disabled and relabelled ("Please wait…") while submitting.

## Agent surface

None, on purpose: agents sign in with keys or tokens, not forms. The markup above is what a
browser agent sees, and it's labelled for that.

## Reference

Every option and type: [reference/auth](reference/auth/index.md). Labels and messages are all
overridable through `labels` and `messages`. To draw the form with another UI library, see
[Writing a renderer](renderers.md).
