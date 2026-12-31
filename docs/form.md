# Form

`tropes/form` · `<trope-form>`

Config-driven forms where accessibility is the point: real labels, linked hints and errors, an
error summary that takes focus, fieldsets for groups, and a tab order that follows the page. The same config is also a tool an agent can call.

**Use it** for any form you'd otherwise hand-build: contact, settings, sign-up details, "add a
project".
**Use [auth](auth.md)** for sign-in, sign-up and password reset; it has those flows built in.

## Quick start

```ts
import { defineForm, defineFormElement } from "tropes/form";

defineFormElement(); // registers <trope-form>

document.querySelector("trope-form").config = defineForm({
  name: "contact",
  title: "Contact us",
  fields: [
    { type: "text", name: "fullName", label: "Full name", required: true, autocomplete: "name" },
    { type: "email", name: "email", label: "Email", required: true, hint: "We'll only use this to reply." },
    { type: "radio", name: "topic", label: "Topic", required: true, options: ["Bug", "Idea", "Other"] },
    { type: "text", name: "other", label: "Which topic?", required: true, showWhen: (v) => v.topic === "Other" },
    { type: "textarea", name: "message", label: "Message", required: true, maxLength: 2000 },
  ],
  onSubmit: async (values) => {
    const res = await fetch("/api/contact", { method: "POST", body: JSON.stringify(values) });
    if (!res.ok) return { error: "We couldn't send that. Please try again." };
  },
});
```

## Fields

Every field has `type`, `name`, `label`, and optionally `hint`, `required`, `disabled`, `description` (for
agents), `requiredMessage`, `showWhen(values)` and `validate(value, values)`. Both callbacks get the values
`onSubmit` would: a number field is a number, or `undefined` when it's empty.

**In TypeScript,** `defineForm` types `onSubmit`'s values from the fields. Above, `values.topic` is
`"Bug" | "Idea" | "Other"`, and `values.other` is optional because its `showWhen` can hide it (as is any `disabled` field). An
optional number can be `undefined`, and an optional select or radio can be `""`. Put `fields` before
`onSubmit`, or the values may stay untyped. Fields built at runtime (a `FieldSpec[]`) give
`Record<string, unknown>`.

**Typos** don't pass quietly:

- An option the field's `type` doesn't have (`requird`) is a type error, and throws at setup.
- A name in `initialValues` or `fieldErrors` that isn't a field is a type error.
- `showWhen` and `validate` can't be checked by type, since their values depend on the fields they're part
  of. Reading a name that isn't a field (`v.categry`) throws at setup. If the read sits behind a condition,
  it's logged to the console when it happens.

| `type` | Draws | Extra options | Value |
|---|---|---|---|
| `text`, `tel`, `email`, `url` | `<input>`; no spellcheck or auto-capitals on `email` and `url` | [`list`](#suggestions), `minLength`, `maxLength`, `pattern` + `patternMessage` | string |
| `password` | `<input type=password>` | as text, without `list` | string |
| `textarea` | `<textarea>` | `minLength`, `maxLength`, `rows` | string |
| `number` | text input with a numeric keyboard (`inputmode`) | `min`, `max`, `step` | number, or `undefined` when empty |
| `date`, `time`, `datetime-local` | the browser's own picker | `min`, `max`, written like the value: `2026-12-31`, `09:30`, `2026-12-31T09:30` | string |
| `select` | `<select>` with an empty "Choose…" first option | `options` | string |
| `radio` | a radio group in a `<fieldset>` | `options` | string |
| `checkbox` | one checkbox, label after the box | | boolean |
| `checkbox` with `options` | a checkbox group in a `<fieldset>` | `options` | string[] |

`options` are `{ value, label, disabled? }` objects or plain strings (used as both). A value that isn't
listed, or is disabled, is refused, except that a form can keep a disabled one it opened with.

**HTML attributes** keep their DOM names, types and meanings:

- Fields people type in also take `autocomplete`, `placeholder`, `readOnly`, `inputMode`, `spellcheck` and
  `autocapitalize`, where HTML allows them for that type. In TypeScript, a misspelled `autocomplete` token
  is an error.
- **`pattern`** is a string that has to match the whole value. One the browser would ignore as invalid
  throws at setup.
- **`step`** counts from `min`, or from 0. Unlike HTML, leaving it out means any number is fine. If you
  expect decimals, set it (`0.1`, or `"any"`) so phones show a keyboard with a decimal point.
- **`disabled`** fields aren't checked or submitted. **`readOnly`** ones are submitted, but not checked,
  because nobody could fix them.

### Suggestions

`list: ["US-05", "S-04"]` offers suggestions in a native `<datalist>`. People can still type something
else. For a value that has to be one of a set, use `select`.

There's no field that searches a server for options as someone types. See
[What tropes doesn't include](../README.md#what-tropes-doesnt-include).

### Groups and conditions

**Groups:** put fields in `{ legend: "Shipping", hint?, fields: [...], showWhen? }` to draw them
in a `<fieldset>` with a `<legend>`.

**Conditional fields:** `showWhen(values)` hides a field (or group) until it returns true.
Hidden fields aren't validated or submitted, and they're `inert`, so they can't take focus even
if page CSS overrides `[hidden]`. Put a conditional field right after the one that controls it,
so it appears where the person is.

**Number fields** are text inputs with a numeric keyboard rather than `type=number`, which
changes value on scroll and hides bad input.

## Validation

Built in, per field: required; email and URL shape; number range and `step`; date and time range; length;
`pattern`; and that a choice is one of the `options`. Then the
field's own `validate`, then `schema` (any [Standard Schema](https://standardschema.dev)) over
all values, then your `onSubmit`, which can return `{ error, fieldErrors }`.

Default messages say what to do, not what went wrong ("Enter full name.", "Choose topic.",
"Rating must be 5 or less."), and are all overridable through `messages`. Where the browser has the same check, the message has its
[`ValidityState`](https://developer.mozilla.org/docs/Web/API/ValidityState) name: `badInput`, `tooShort`, `tooLong`, `rangeUnderflow`,
`rangeOverflow`, `stepMismatch` and `patternMismatch`. Labels are fitted into
sentences: lowercased unless they're acronyms, trailing punctuation dropped. A label that's a question is
quoted: "Answer “How do you claim?”."

If a label still reads badly ("Enter covered until."), set `requiredMessage` on that field. `patternMessage`
does the same for `pattern`.

**When errors appear:** a field is checked when you leave it (if you've typed something) and on
submit. Once it shows an error, it re-checks as you type, so the error clears the moment it's
fixed.

## Accessibility

What the markup guarantees:

- **Labels:** every control has a `<label>`; radio and checkbox groups are a `<fieldset>` whose
  `<legend>` is the question. A `placeholder` never replaces the label; put anything people need to
  remember in `hint`, because a placeholder disappears once they type.
- **Optional/required in words:** by default optional fields say "(optional)", because most
  fields are required. Set `mark: "required"` to mark required ones instead. The `required`
  attribute is set either way.
- **Hints and errors are announced with the field:** both are linked with `aria-describedby`
  (from the `<fieldset>` for groups). Errors sit between the label and the control, start with a
  hidden "Error:", and the control gets `aria-invalid`.
- **Error summary:** a failed submit shows "There is a problem" with a link per error at the top
  of the form and moves focus to it. Following a link focuses that field and scrolls its label
  into view; in a radio group, that's the chosen option.
- **Keyboard:** no positive `tabindex` anywhere, so tab order is the order you read the form in.
  A radio group is one tab stop (arrow keys choose). Hidden conditional fields are skipped.
  Enter in a text field submits.
- **Submit is never disabled.** While submitting, the form is `aria-busy` and the button says
  "Submitting…"; a second submit is ignored.
- **Autofill:** pass `autocomplete` tokens (`name`, `street-address`, `new-password`…); email and
  phone fields get `email` and `tel` by default.

## Unsaved changes

`form.unsaved` says whether the form has changes, and `onUnsaved(unsaved)` runs when that flips.
`onCancel(unsaved)` adds a Cancel button and tells you whether there's something to lose. See
[Unsaved changes](navigation.md#unsaved-changes).

## Events

| Event | `detail` | When |
|---|---|---|
| `trope-form:success` | `{ state, values }` | `onSubmit` finished without errors |
| `trope-form:error` | `{ state, values }` | a submit failed validation, returned errors, or threw |

## Styling hooks

| Selector | What |
|---|---|
| `.trope-form` | the `<form>`; `data-form` is the config's `name` |
| `.trope-form__summary`, `__summary-title`, `__summary-list` | the error summary |
| `.trope-form__field`, `--{type}`, `--error` | each field (`--checkboxes` for a checkbox group); `--error` while it shows an error |
| `.trope-form__label`, `__legend`, `__marker` | labels, group questions, "(optional)" |
| `.trope-form__hint`, `.trope-form__error` | hint and error text |
| `.trope-form__options`, `.trope-form__option` | radio/checkbox lists and each choice |
| `.trope-form__group`, `__group-legend` | field groups |
| `.trope-form__actions`, `__submit`, `__cancel` | buttons |
| `[aria-invalid="true"]` | a control with an error |

Add `[hidden] { display: none !important; }` to your CSS if any rule sets `display` on these
classes. tropes also makes hidden fields `inert`, so focus is safe either way.

## Agent surface

```ts
import { createFormTool } from "tropes/form";

const { tool, call } = createFormTool(config);
// tool: { name: "submit_contact", description, inputSchema }
await call({ fullName: "Wedge", email: "wedge@example.com", topic: "Bug", message: "…" });
// → { ok: true } or { ok: false, errors: { email: "Enter an email address like name@example.com." } }
```

The input schema comes from the fields: types, `enum`s for choices, `format`s for email, URL
and date, ranges, steps and lengths, and `required` for required fields that are always shown. Disabled and read-only fields are left out: an agent can't change them either. A call
goes through the same checks, the same schema and the same `onSubmit` as a person's submit, and
returns messages an agent can act on instead of throwing.

## Reference

[reference/form](reference/form.md). Custom rendering: [Writing a renderer](renderers.md).
