# Toast

`tropes/toast` · functions, no element

Short messages that appear without taking focus, are announced to screen readers, and pause
while someone is reading them. `await` one to learn how it closed.

**Use it** for confirmations ("Saved."), undoable actions ("Moved to trash. Undo") and
non-blocking errors.
**Use [dialog](dialog.md) instead** when the person must answer before going on, and inline
text when the message belongs next to the thing it's about (form errors).

## Quick start

```ts
import { setupToasts, toast } from "tropes/toast";

setupToasts(); // at startup: creates the live regions so the first toast is announced

toast("Saved.", { kind: "success" });

const result = await toast("“Setup notes” moved to trash.", {
  action: { label: "Undo", onAction: () => restore("setup-notes") },
});
// result: "action" | "dismiss" | "timeout"
```

## Options

`toast(message, options)`:

| Option | |
|---|---|
| `kind` | `"info"` (default), `"success"`, or `"error"`. Errors are announced at once and stay until dismissed. |
| `duration` | Milliseconds, or `"persistent"`. Default: 6 seconds plus reading time for long messages; persistent for errors and toasts with an action. |
| `action` | `{ label, onAction }`: a button in the toast (Undo, Retry). Pressing it closes the toast. |

It returns a promise of `"timeout"`, `"dismiss"` or `"action"`, with a `dismiss()` method to
close it early.

`setupToasts({ label?, max?, dismissLabel?, container? })` sets the region's name ("Notifications"),
how many show at once (3; the rest queue), the close button's name ("Dismiss notification"), and
where the region goes (`document.body`). `teardownToasts()` removes it.

## Accessibility

- **Never takes focus.** Toasts appear without moving focus.
- **Announced, without the clutter.** The visible list isn't a live region (that would read every
  button out). Only the message text goes into hidden live regions: `role="status"` (polite) for
  info and success, `role="alert"` (assertive) for errors. The regions exist before any message
  (call `setupToasts()` at startup), which screen readers need. Repeating a message announces it
  again.
- **Time to read (WCAG 2.2.1).** The countdown pauses while a toast is hovered or has focus, and
  while the page is hidden. Errors and toasts with an action don't time out at all.
- **Reachable.** The region is the last thing on the page, so Tab reaches a toast's buttons, and
  the region is a landmark named "Notifications". Escape dismisses the focused toast.
- **Focus isn't stranded.** If a toast closes while focus is in it, focus returns to where it was
  before entering the toast.
- **Labelled close button.** The × is a `<button>` named "Dismiss notification".

Respect `prefers-reduced-motion` in your CSS if you animate toasts in.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-toasts` | the region (a `<section>`) |
| `.trope-toasts__list` | the visible stack; position it (e.g. fixed, bottom right) |
| `.trope-toast`, `[data-kind]` | each toast and its kind |
| `.trope-toast__message`, `__action`, `__dismiss` | its parts |

## Agent surface

None: toasts are feedback for people. Agents get results from the actions themselves.

## Reference

[reference/toast](reference/toast.md).
