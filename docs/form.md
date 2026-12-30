# Form

`tropes/form` · `<trope-form>`

Config-driven forms where accessibility is the point: real labels, linked hints and errors, an
error summary that takes focus, fieldsets for groups, a keyboard-first combobox, and a tab order
that follows the page. The same config is also a tool an agent can call.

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
    { kind: "text", name: "fullName", label: "Full name", required: true, autocomplete: "name" },
    { kind: "email", name: "email", label: "Email", required: true, hint: "We'll only use this to reply." },
    { kind: "radio", name: "topic", label: "Topic", required: true, options: ["Bug", "Idea", "Other"] },
    { kind: "text", name: "other", label: "Which topic?", required: true, showWhen: (v) => v.topic === "Other" },
    { kind: "textarea", name: "message", label: "Message", required: true, maxLength: 2000 },
  ],
  onSubmit: async (values) => {
    const res = await fetch("/api/contact", { method: "POST", body: JSON.stringify(values) });
    if (!res.ok) return { error: "We couldn't send that. Please try again." };
  },
});
```

## Fields

Every field has `kind`, `name`, `label`, and optionally `hint`, `required`, `description` (for
agents), `showWhen(values)` and `validate(value, values)`. Both callbacks get the values `onSubmit`
would: a number field is a number, or `undefined` when it's empty.

**In TypeScript,** `defineForm` types `onSubmit`'s values from the fields. Above, `values.topic` is
`"Bug" | "Idea" | "Other"`, and `values.other` is optional because its `showWhen` can hide it. An
optional number can be `undefined`, and an optional select or radio can be `""`. Put `fields` before
`onSubmit`, or the values may stay untyped. Fields built at runtime (a `FieldSpec[]`) give
`Record<string, unknown>`.

| `kind` | Draws | Extra options | Value |
|---|---|---|---|
| `text`, `password`, `tel` | `<input>` | `autocomplete`, `minLength`, `maxLength`, `pattern` + `patternMessage` | string |
| `email`, `url` | `<input type=email/url>`, no spellcheck or auto-capitals | as text | string |
| `textarea` | `<textarea>` | as text, `rows` | string |
| `number` | text input with a numeric keyboard (`inputmode`) | `min`, `max`, `step` | number, or `undefined` when empty |
| `date` | `<input type=date>` | `min`, `max` (YYYY-MM-DD) | string |
| `select` | `<select>` with an empty "Choose…" first option | `options` | string |
| `radio` | a radio group in a `<fieldset>` | `options` | string |
| `checkboxes` | a checkbox group in a `<fieldset>` | `options` | string[] |
| `checkbox` | one checkbox, label after the box | | boolean |
| `combobox` | a searchable text input with a popup list | `options` (list or `async (query) => Option[]`), [`labelFor`](#looked-up-options), `allowCustom` | string |

`options` are `{ value, label }` objects or plain strings (used as both).

### Looked-up options

When a combobox's `options` is a function, the form only knows the options a search has returned.
If it opens with a stored value, such as an id, use `labelFor` to say what to show for it:

```ts
{
  kind: "combobox",
  name: "owner",
  label: "Owner",
  options: (query) => searchPeople(query), // → [{ value: "7", label: "Ana" }]
  labelFor: (id) => getPerson(id).then((person) => person?.name),
}
```

- Return the label or a promise of it. It's asked once, for the value the form opened with. Until it
  answers, or if it fails or returns nothing, the field shows the stored value. A late label never
  replaces what someone has typed.
- The value the form opened with is accepted without being picked again, even if it's no longer an
  option. Check it in `onSubmit` if that matters.
- Agent tools use it to check a value they're given; without it they search for the value as text,
  which only finds an id if your search matches ids.

### Groups and conditions

**Groups:** put fields in `{ group: "Shipping", hint?, fields: [...], showWhen? }` to draw them
in a `<fieldset>` with a `<legend>`.

**Conditional fields:** `showWhen(values)` hides a field (or group) until it returns true.
Hidden fields aren't validated or submitted, and they're `inert`, so they can't take focus even
if page CSS overrides `[hidden]`. Put a conditional field right after the one that controls it,
so it appears where the person is.

**Number fields** are text inputs with a numeric keyboard rather than `type=number`, which
changes value on scroll and hides bad input.

## Validation

Built in, per field: required; email and URL shape; number range; date range; length; `pattern`;
and for a combobox, that the value is one of its options (unless `allowCustom`). Then the
field's own `validate`, then `schema` (any [Standard Schema](https://standardschema.dev)) over
all values, then your `onSubmit`, which can return `{ error, fieldErrors }`.

Default messages say what to do, not what went wrong ("Enter full name.", "Choose topic.",
"Rating must be 5 or less."), and are all overridable through `messages`. Labels are fitted into
sentences: lowercased unless they're acronyms, trailing punctuation dropped.

**When errors appear:** a field is checked when you leave it (if you've typed something) and on
submit. Once it shows an error, it re-checks as you type, so the error clears the moment it's
fixed.

## Accessibility

What the markup guarantees:

- **Labels:** every control has a `<label>`; radio and checkbox groups are a `<fieldset>` whose
  `<legend>` is the question. No placeholder is ever used as a label.
- **Optional/required in words:** by default optional fields say "(optional)", because most
  fields are required. Set `mark: "required"` to mark required ones instead. The `required`
  attribute is set either way.
- **Hints and errors are announced with the field:** both are linked with `aria-describedby`
  (from the `<fieldset>` for groups). Errors sit between the label and the control, start with a
  hidden "Error:", and the control gets `aria-invalid`.
- **Error summary:** a failed submit shows "There is a problem" with a link per error at the top
  of the form and moves focus to it. Following a link focuses that field and scrolls its label
  into view.
- **Keyboard:** no positive `tabindex` anywhere, so tab order is the order you read the form in.
  A radio group is one tab stop (arrow keys choose). Hidden conditional fields are skipped.
  Enter in a text field submits.
- **Submit is never disabled.** While submitting, the form is `aria-busy` and the button says
  "Submitting…"; a second submit is ignored.
- **Autofill:** pass `autocomplete` tokens (`name`, `street-address`, `new-password`…); email and
  phone fields get `email` and `tel` by default.

### Combobox keyboard

Follows the ARIA [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with a
listbox popup. Focus never leaves the input; the highlighted option is announced through
`aria-activedescendant`.

| Key | Does |
|---|---|
| typing | searches (async sources are debounced) and opens the list |
| ↓ / ↑ | open the list, then move through it (wrapping) |
| Alt + ↓ | open the list without moving |
| Enter | pick the highlighted option (doesn't submit the form); with the list closed, submits as usual |
| Escape | close the list; if it's already closed, clear the text |
| Tab | close the list and move on; options are never tab stops |

The number of matches is announced in a status region ("2 results available"). Typing an
option's label exactly counts as picking it. `attachCombobox` is exported for use outside forms,
with a `mode: "inline"` (list always shown, best match highlighted, Escape left to the
container) that the [command palette](command.md) uses.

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
| `.trope-form__field`, `--{kind}`, `--error` | each field; `--error` while it shows an error |
| `.trope-form__label`, `__legend`, `__marker` | labels, group questions, "(optional)" |
| `.trope-form__hint`, `.trope-form__error` | hint and error text |
| `.trope-form__options`, `.trope-form__option` | radio/checkbox lists and each choice |
| `.trope-form__group`, `__group-legend` | field groups |
| `.trope-form__actions`, `__submit`, `__cancel` | buttons |
| `.trope-combobox`, `__listbox`, `__option`, `__empty` | the combobox; the highlighted option has `aria-selected="true"` |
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
and date, ranges and lengths, and `required` for required fields that are always shown. A call
goes through the same checks, the same schema and the same `onSubmit` as a person's submit, and
returns messages an agent can act on instead of throwing.

## Reference

[reference/form](reference/form.md). Custom rendering: [Writing a renderer](renderers.md).
