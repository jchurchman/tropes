# Command palette

`tropes/command` · functions, no element

A searchable list of your app's commands in a modal dialog, opened with ⌘K / Ctrl+K or a
button. The same list is also a tool an agent can call.

**Use it** when an app has more actions than fit in its menus, or for power users who live on
the keyboard.
**Don't make it the only way** to do something: it's a shortcut, so keep every command reachable
from the regular interface too.

## Quick start

```ts
import { setupCommandPalette } from "tropes/command";

const palette = setupCommandPalette({
  triggers: [document.querySelector("#open-palette")], // a visible button: shortcuts aren't discoverable
  commands: [
    { id: "new-project", label: "New project", group: "Projects", shortcut: "N", run: () => openNewProject() },
    { id: "toggle-theme", label: "Toggle dark mode", keywords: ["theme", "appearance"], run: toggleTheme },
    { id: "delete", label: "Delete project", when: () => !!currentProject(), run: deleteProject },
  ],
});
```

## Options

`setupCommandPalette(config)` returns `{ open, close, isOpen, destroy }`.

| Option | |
|---|---|
| `commands` | `Command[]`, or a function returning them (called each time the palette opens). |
| `hotkey` | `"mod+k"` (default: ⌘K on Mac, Ctrl+K elsewhere), another combination (`"ctrl+shift+p"`), or `false`. |
| `triggers` | Buttons that open the palette. They get `aria-haspopup="dialog"` and `aria-keyshortcuts`. |
| `title`, `label` | The dialog's name ("Command palette") and the search box's visible label ("Search commands"). |
| `noResults`, `results` | "No matching commands", and the announced count ("3 commands"). |

A **command** is `{ id, label, run, keywords?, group?, shortcut?, description?, when? }`.
`group` and `shortcut` show after the label; `shortcut` is display only, so binding it is up to
you. `when()` hides the command while it returns false. `description` explains it to agents.

**Search:** every word typed must appear in the label, keywords or group. Results starting with
the query come first, then ones with a word that starts with it, then the rest, keeping your
order within each. `rankCommands(commands, query)` is exported if you want it elsewhere.

## Keyboard

| Key | Does |
|---|---|
| ⌘K / Ctrl+K | open or close the palette |
| typing | filters; the best match is highlighted |
| ↓ / ↑ | move through the results (wrapping) |
| Enter | run the highlighted command |
| Escape | close |

## Accessibility

- **A real modal:** a native `<dialog>` opened with `showModal()`, named by its title. The browser
  keeps focus inside, makes the page inert, and closes it on Escape.
- **A labelled combobox:** the search box has a visible label, `role="combobox"` with an
  always-open listbox, and the highlighted command is announced through
  `aria-activedescendant` while focus stays in the box. The number of matches is announced.
- **Focus goes back:** closing returns focus to where it was, unless the command moved it
  somewhere on purpose (to a search box, say); then it stays there.
- **Not shortcut-only:** pass `triggers` so there's a visible, focusable way in.
  `aria-keyshortcuts` tells assistive technology about the hotkey.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-palette`, `::backdrop` | the dialog |
| `.trope-palette__title`, `__label`, `__input` | its title, the search label and box |
| `.trope-combobox__listbox`, `__option`, `__hint`, `__empty` | the results; the highlighted one has `aria-selected="true"` |

## Agent surface

```ts
import { createCommandTool } from "tropes/command";

const commands = createCommandTool(config);
commands.tool(); // { name: "run_command", inputSchema: { command: enum of available ids }, description lists them }
await commands.call({ command: "toggle-theme" }); // → { ok: true }
```

`tool()` reads `when()` each time, so an agent only sees commands that apply right now.

## Reference

[reference/command](reference/command.md).
