# Writing a renderer

Draw any trope with your own UI kit by giving it a different renderer.

Each trope is split in three ([decision 5](decisions.md#5-three-layers-core-renderer-delivery)):

- a **core**: plain TypeScript with no DOM, holding state, validation and logic;
- a **renderer**: draws the core's state and sends user actions back to it;
- a **delivery**: the custom element that wires the two together.

Tropes ships one renderer per trope: plain semantic HTML. To draw a trope with another UI kit
(your design system, or later MUI or Ant through a framework binding), write a renderer and
give it to the element:

```ts
const el = document.querySelector("trope-form");
el.renderer = myFormRenderer; // swaps the drawing; the config and behavior stay the same
el.config = config;
```

## The contract

A renderer is an object with a `mount` method. It draws into the host element and returns a
way to undo that. It never fetches, validates or decides anything. It reads state from the
controller, calls the controller's methods, and redraws when the controller notifies it.

| Trope | Renderer type | `mount(...)` | Returns |
|---|---|---|---|
| form | `FormRenderer` | `(host, controller)` | `unmount()` |
| auth | `FormRenderer` (auth is a form preset) | `(host, controller)` | `unmount()` |
| wizard | `WizardRenderer` | `(host, wizard)` | `unmount()` |
| list-detail | `ListDetailRenderer` | `(host, controller)` | `{ focus(), unmount() }` |
| detail | `DetailRenderer` | `(host, controller)` | `{ focus(), unmount() }` |
| table | `TableRenderer` | `(host, controller)` | `unmount()` |
| board | `BoardRenderer` | `(host, board)` | `unmount()` |
| shell | `ShellRenderer` | `(host, config, content, current, actions)` | `{ main, actions, setCurrent(current), unmount() }` |

A shell renderer places `content` in `<main>` and `actions` (the page's `slot="actions"` elements) in the
header, as they are, and hands both back to the host on `unmount()`. It returns the two elements holding them,
`main` and `actions`, because the shell puts later children there itself. Always draw `actions`: the shell
hides it while it's empty.

### Controllers

Every controller has `getState()` and `subscribe(listener)`. The listener is called after every
change, and `subscribe` returns a function that stops listening. Beyond that:

- **form:** `fields` (each with its `spec` and `group`), `labels`, `isVisible(field)`, `isGroupVisible(group)`,
  `setValue(name, value)`, `touch(name)`, `submit()`, and `cancel()` for the
  Cancel button (drawn only if `config.onCancel` is set). State holds `values`, `errors`,
  `formError`, `status` and `failedSubmits` (move focus to the summary when it goes up).
- **wizard:** call `setDraft(values)` whenever the open step's form changes, or `unsaved` misses what's
  being typed.
- **detail and list-detail, editing:** `edit()`, `save(values)`, and `cancelEditing()` for the form's Cancel.
  Call `setUnsaved(unsaved)` when the edit form's `unsaved` changes.
- **list-detail:** `visible()`, `openItem()`, `options(key)`, `idOf(item)`, `setText`,
  `setFilter`. State holds `openId`. `resolved` holds labels and resolved fields (each field has
  a `read(item)`). `config.itemHref(id)` gives
  the URL for an item (`null` for the list), so rows can be real links.
- **table:** `pageRows()`, `rows()`, `pageCount()`, `options(key)`, `idOf(item)`, `setText`,
  `setFilter`, `toggleSort(key)`, `setPage(n)`. `resolved` holds columns, the row-header field
  and the set of sortable keys.

`options(key)` returns a filter's stored values. `resolved.field(key).options` has their labels, if the
field lists any. A board's columns are in `resolved.columns`. Draw `visible(column)`, not
`getState().columns`, or the search and filters do nothing; `move()` takes positions in the whole column.

Draw the search box and filters from `asked()`, which is the newest query. The state has the one to show,
and can be behind while the app is answering [`onQuery`](navigation.md#search-sort-and-page).

Table, list-detail and board states also carry `status` and an `error` message from the app
([Your data](data.md)). Items can change at any time, so a renderer for them has to redraw without
losing focus, an open edit form, an open menu or a drag.

`renderValue(field, item, title)` from `tropes/list-detail` draws one field value by its type,
if you want to reuse the default value rendering.

## What a renderer must keep

The semantic-HTML renderers set the accessibility bar. A replacement should keep:

- real labels on inputs, fieldsets for groups, and the `autocomplete` tokens in the config;
- errors tied to their fields (`aria-invalid` and `aria-describedby`, or the kit's equivalent);
- focus moves: the error summary on a failed submit, the detail heading on open, the row on
  return;
- real links for anything that navigates (rows, row headers, nav), with plain left-clicks going to
  `config.onNavigate` when there is one;
- `aria-sort` on the sorted column, and `aria-current="page"` on current-page links.

The tests under `src/*/` show the behavior each renderer is expected to keep.

To draw on a server as well, a renderer can only build elements while it mounts, not search or measure the page. See
[Custom drawing](server.md#custom-drawing).

## Example: a form renderer for a design system

```ts
import type { FormRenderer } from "tropes/form";

// A sketch: a real one also draws groups, hints, the error summary and each field type.
export const acmeForm: FormRenderer = {
  mount(host, controller) {
    const form = document.createElement("acme-form");
    const inputs = controller.fields.map(({ spec }) => {
      const input = document.createElement("acme-input");
      Object.assign(input, { label: spec.label, type: spec.type, name: spec.name, hint: spec.hint ?? "" });
      input.addEventListener("input", () => controller.setValue(spec.name, input.value));
      input.addEventListener("blur", () => controller.touch(spec.name));
      form.append(input);
      return [spec.name, input] as const;
    });
    const submit = Object.assign(document.createElement("acme-button"), { textContent: controller.labels.submit });
    submit.addEventListener("click", () => controller.submit());
    form.append(submit);

    const unsubscribe = controller.subscribe((state) => {
      for (const [name, input] of inputs) input.error = state.errors[name] ?? "";
      submit.loading = state.status === "submitting";
    });

    host.append(form);
    return () => {
      unsubscribe();
      form.remove();
    };
  },
};
```
