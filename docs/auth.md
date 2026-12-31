# Auth

`tropes/auth` · `<trope-auth>`

Sign-in, sign-up, reset-request and choose-a-new-password screens, with optional third-party
sign-in buttons. Tropes draws them and validates them; you supply `onSubmit` (and
`onProvider`) and talk to your own backend. Nothing here authenticates anyone or keeps a
session.

Auth is a set of presets on the [form](form.md) trope, so it shares the form's validation,
error summary, keyboard behavior and accessibility guarantees.

**Use it** when you'd otherwise hand-build the same email/password screens again.
**Skip it** if your auth provider already hosts its own login pages.

## Quick start

```ts
import { defineAuth, defineAuthElement } from "tropes/auth";

defineAuthElement(); // registers <trope-auth>

document.querySelector("trope-auth").config = defineAuth({
  mode: "sign-in",
  rememberMe: true,
  links: { forgotPassword: "/reset", signUp: "/join" },
  providers: [{ id: "github", label: "GitHub" }],
  onProvider: (id) => location.assign(`/auth/${id}`),
  onSubmit: async ({ email, password, rememberMe }) => {
    const res = await fetch("/api/login", { method: "POST", body: JSON.stringify({ email, password, rememberMe }) });
    if (res.status === 401) return { error: "Wrong email or password." };
    if (!res.ok) throw new Error("login failed"); // shows the generic message
    location.assign("/");
  },
});
```

## Modes

| `mode` | Fields | Submit | Links shown |
|---|---|---|---|
| `"sign-in"` | identifier, password, remember me (if `rememberMe`) | Sign in | forgot password, sign up |
| `"sign-up"` | identifier, password (min length), confirm (unless `confirmPassword: false`) | Create account | sign in |
| `"reset"` | identifier | Send reset link | back to sign in |
| `"new-password"` | new password (min length), confirm | Set new password | back to sign in |

`"new-password"` is the page a reset link opens. Read the reset token from the URL yourself and
send it with the new password in `onSubmit`.

The identifier is an email field by default; `identifier: "username"` makes it a text field.
`onSubmit` receives only the fields the mode shows: `email` or `username`, `password`,
`confirmPassword`, `rememberMe`. In TypeScript, `defineAuth` types them from `mode` and the other options, so
`password` is a `string` on sign-in. If `mode` is only known at runtime, they're all optional.

**Providers:** `providers: [{ id, label }]` adds "Continue with {label}" buttons above the form
on sign-in and sign-up, then an "or". Pressing one calls `onProvider(id)`; start your OAuth flow
there.

**Initial values:** `initialValues: { email, username, rememberMe }` fills fields in. Those the mode
doesn't show are ignored, so an email typed on the sign-in page can go to the reset page as it is.
Passwords can't be prefilled; passing one throws an error.

## Validation

Built in: required fields, email shape, the new password's minimum length (default 8, set
`password.minLength`; it's shown as a hint, "At least 8 characters."), and the confirm field
matching the password. Then `schema` (any [Standard Schema](https://standardschema.dev)), then
your `onSubmit`, which can return `{ error }` (shown in the error summary), `{ fieldErrors: {
email: "Already registered." } }`, or both. Throwing shows a generic message.

Messages are the form trope's ("Enter email.", "Password must be at least 8 characters.") plus
`mismatch` ("Passwords do not match."). Override any of them with `messages`, and any text with
`labels`.

## Events

Both bubble and are composed. `event.detail.state` is the form state.

| Event | When |
|---|---|
| `trope-auth:success` | `onSubmit` finished without returning errors or throwing |
| `trope-auth:error` | a submit failed validation, returned errors, or threw |

## Styling hooks

The auth parts, plus the [form's hooks](form.md#styling-hooks) for everything inside the form.

| Selector | What |
|---|---|
| `.trope-auth` | the root; `data-mode` is the mode |
| `.trope-auth__providers`, `.trope-auth__provider` | the provider list and each button (`data-provider` is its id) |
| `.trope-auth__or` | the "or" between providers and the form |
| `.trope-auth__form` | holds the `.trope-form` |
| `.trope-auth__links` | the `<nav>` of links under the form |

## Accessibility

Everything the [form guarantees](form.md#accessibility), plus:

- **Password managers:** the email field uses `autocomplete="username"` (it's the account
  name), sign-in uses `current-password`, and sign-up and new-password use `new-password` on
  both fields, which also lets browsers suggest a strong password.
- The form is named after its action ("Sign in"), and the links under it are a `<nav>` labelled
  "More options".
- No field is marked "(optional)": every auth field is required except the remember-me
  checkbox.
- Provider buttons are real `<button type="button">`s that read "Continue with GitHub", not
  logo-only icons.

## Agent surface

None, on purpose: agents sign in with keys or tokens, not forms.

## Reference

[reference/auth](reference/auth/index.md). `authForm(config)` returns the form config auth
builds, if you want to draw it with `<trope-form>` or your own [renderer](renderers.md).
