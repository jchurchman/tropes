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
const el = document.querySelector("trope-auth");
el.renderer = myAuthRenderer; // swaps the drawing; the config and behavior stay the same
el.config = config;
```

## The contract

A renderer is an object with a `mount` method. It draws into the host element and returns a
way to undo that. It never fetches, validates or decides anything. It reads state from the
controller, calls the controller's methods, and redraws when the controller notifies it.

| Trope | Renderer type | `mount(...)` | Returns |
|---|---|---|---|
| auth | `AuthRenderer` | `(host, controller)` | `unmount()` |
| form | `FormRenderer` | `(host, controller)` | `unmount()` |
| list-detail | `ListDetailRenderer` | `(host, controller, nav)` | `unmount()` |
| table | `TableRenderer` | `(host, controller)` | `unmount()` |
| shell | `ShellRenderer` | `(host, config, content)` | `{ refresh(), unmount() }` |

Dialog has no renderer: it's a thin layer on native `<dialog>`.

### Controllers

Every controller has `getState()` and `subscribe(listener)`. The listener is called after every
change, and `subscribe` returns a function that stops listening. Beyond that:

- **auth:** `fields` (what to draw, with label, input kind, `autocomplete`, required, min
  length), `labels`, `setValue(name, value)`, `touch(name)` (on blur), `submit()`. State holds
  `values`, `errors`, `formError` and `status`.
- **form:** `fields` (each with its `spec` and `group`), `labels`, `isVisible(field)`,
  `setValue(name, value)`, `touch(name)`, `rememberOptions(name, options)` and
  `optionLabel(name, value)` for comboboxes, `submit()`. State holds `values`, `errors`,
  `formError`, `status` and `failedSubmits` (move focus to the summary when it goes up).
  `attachCombobox` gives a renderer the keyboard-complete combobox.
- **list-detail:** `visible()`, `selected()`, `options(key)`, `idOf(item)`, `setText`,
  `setFilter`, `select(id | null)`. `resolved` holds labels and resolved fields (each field has
  a `read(item)`). `nav.hrefFor(id)` gives the URL for an item, so rows can be real links.
- **table:** `pageRows()`, `rows()`, `pageCount()`, `options(key)`, `idOf(item)`, `setText`,
  `setFilter`, `toggleSort(key)`, `setPage(n)`. `resolved` holds columns, the row-header field
  and the set of sortable keys.

`renderValue(field, item, title)` from `tropes/list-detail` draws one field value by its type,
if you want to reuse the default value rendering.

## What a renderer must keep

The semantic-HTML renderers set the accessibility bar. A replacement should keep:

- real labels on inputs, and the `autocomplete` tokens the auth controller supplies;
- errors tied to their fields (`aria-invalid` and `aria-describedby`, or the kit's equivalent);
- focus moves: the first invalid field on a failed submit, the detail heading on open, the row
  on return;
- real links for anything that navigates (rows, row headers, nav);
- `aria-sort` on the sorted column, and `aria-current="page"` on current-page links.

The tests under `src/*/` show the behavior each renderer is expected to keep.

## Example: an auth renderer for a design system

```ts
import type { AuthRenderer } from "tropes/auth";

export const acmeAuth: AuthRenderer = {
  mount(host, controller) {
    const form = document.createElement("acme-form");
    const inputs = controller.fields.map((field) => {
      const input = document.createElement("acme-input");
      Object.assign(input, { label: field.label, type: field.kind, name: field.name, autocomplete: field.autocomplete });
      input.addEventListener("input", () => controller.setValue(field.name, input.value));
      input.addEventListener("blur", () => controller.touch(field.name));
      form.append(input);
      return [field.name, input] as const;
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
