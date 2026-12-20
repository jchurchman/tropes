# Dialog

`tropes/dialog` · functions, no element

Awaitable modal dialogs on native `<dialog>`: `await confirm(...)` returns a boolean,
`await prompt(...)` returns a string or `null`.

**Use it** for the confirm/alert/prompt moments in a flow, where you want the answer back in
your code.
**Use plain `<dialog>`** for a modal that's really part of the page's markup, such as a
settings panel. The browser already handles focus containment, Escape and the inert background
for you.

## Quick start

```ts
import { alert, confirm, prompt } from "tropes/dialog";

if (await confirm({ title: "Delete “Setup notes”?", message: "This can't be undone.", confirmLabel: "Delete", destructive: true })) {
  await deleteProject("setup-notes");
  await alert({ title: "Deleted" });
}

const name = await prompt({
  title: "Rename project",
  label: "Project name",
  defaultValue: "tropes",
  validate: (v) => (v.trim().length < 3 ? "Use at least 3 characters." : undefined),
});
if (name !== null) await rename(name);
```

## The functions

| Function | Resolves with | Dismiss (Escape / backdrop) |
|---|---|---|
| `confirm({ title, message?, confirmLabel?, cancelLabel?, destructive? })` | `true` / `false` | `false` |
| `alert({ title, message?, okLabel? })` | nothing, once closed | allowed |
| `prompt({ title, message?, label, defaultValue?, type?, autocomplete?, validate?, submitLabel?, cancelLabel? })` | the text, or `null` | `null` |
| `openDialog({ title, body?, actions, dismissValue?, className? })` | the chosen action's `value` | `dismissValue` |

`openDialog` is the general form. `body` can be text or a DOM node. Each action is
`{ label, value, variant?, autofocus? }`, where `variant` is `"primary"` or `"danger"`. Leave
out `dismissValue` to make a dialog that only its buttons can close: Escape and backdrop clicks
are then ignored.

`prompt`'s `validate` returns an error message to keep the dialog open, or nothing to accept.

## Behavior

- **Initial focus:** the field in a prompt; Cancel in a destructive confirm; otherwise the
  action marked `autofocus`, or the first non-danger action.
- **Enter** in a prompt's field picks the primary action. Only that action is a submit button,
  so Enter never lands on Cancel.
- **Backdrop clicks** close a dismissable dialog. Clicks on the dialog's own padding don't.
- **Afterwards**, focus returns to whatever was focused before, and the `<dialog>` is removed
  from the page.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-dialog`, `::backdrop` | the `<dialog>` and its backdrop; add your own class with `className` |
| `.trope-dialog__title`, `__body` | heading and message |
| `.trope-dialog__field`, `__error` | a prompt's field and its error text |
| `.trope-dialog__actions`, `__action` | the button row and each button |
| `[data-variant="primary"]`, `[data-variant="danger"]` | styled actions |

To stop the page scrolling behind an open dialog:
`html:has(.trope-dialog[open]) { overflow: hidden; }`.

## Accessibility

- Opened with `showModal()`: real modal semantics, focus kept inside, the background inert.
- `aria-labelledby` points at the title and `aria-describedby` at the message.
- A prompt's input has a real `<label>`; errors set `aria-invalid` and are linked with
  `aria-describedby`.
- Safe initial focus for destructive actions (see above).

## Agent surface

None: a dialog is a moment in a person's flow. Browser agents see a standard labelled modal
`<dialog>` with buttons.

## Reference

[reference/dialog](reference/dialog.md).
