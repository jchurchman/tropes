[**tropes**](index.md)

***

[tropes](index.md) / command

# command

## Interfaces

### Command

#### Properties

##### description?

> `optional` **description?**: `string`

What the command does, for agents. Defaults to the label.

##### group?

> `optional` **group?**: `string`

Shown after the label, e.g. "Navigation".

##### id

> **id**: `string`

Unique; also the value agents pass to run_command.

##### keywords?

> `optional` **keywords?**: `string`[]

Other words people might search for ("settings" for "Preferences").

##### label

> **label**: `string`

##### run

> **run**: () => `void` \| `Promise`\<`void`\>

###### Returns

`void` \| `Promise`\<`void`\>

##### shortcut?

> `optional` **shortcut?**: `string`

Shown after the label, e.g. "⌘S". Display only: binding it is up to you.

##### when?

> `optional` **when?**: () => `boolean`

Offer the command only while this returns true.

###### Returns

`boolean`

***

### Palette

#### Methods

##### close()

> **close**(): `void`

###### Returns

`void`

##### destroy()

> **destroy**(): `void`

Remove the dialog, the hotkey and the trigger wiring.

###### Returns

`void`

##### isOpen()

> **isOpen**(): `boolean`

###### Returns

`boolean`

##### open()

> **open**(): `void`

###### Returns

`void`

***

### PaletteConfig

#### Properties

##### commands

> **commands**: [`Command`](#command)[] \| (() => [`Command`](#command)[])

##### hotkey?

> `optional` **hotkey?**: `string` \| `false`

Keyboard shortcut that opens the palette: "mod+k" (default; ⌘K on Mac, Ctrl+K elsewhere), any
"mod+", "ctrl+", "alt+", "shift+" combination, or false for none.

##### label?

> `optional` **label?**: `string`

The search box's visible label. Default "Search commands".

##### noResults?

> `optional` **noResults?**: `string`

##### results?

> `optional` **results?**: (`n`) => `string`

###### Parameters

###### n

`number`

###### Returns

`string`

##### title?

> `optional` **title?**: `string`

Names the dialog. Default "Command palette".

##### triggers?

> `optional` **triggers?**: `HTMLElement`[]

Buttons that open the palette. They get aria-haspopup and aria-keyshortcuts.

## Functions

### createCommandTool()

> **createCommandTool**(`config`): `object`

The palette's commands as one tool an agent can call: `run_command`, with every available
command's id as an allowed value and its description in the tool's description.

#### Parameters

##### config

[`PaletteConfig`](#paletteconfig)

#### Returns

`object`

##### call

> **call**: (`args`) => `Promise`\<\{ `ok`: `true`; \} \| \{ `error`: `string`; `ok`: `false`; \}\>

###### Parameters

###### args

###### command?

`unknown`

###### Returns

`Promise`\<\{ `ok`: `true`; \} \| \{ `error`: `string`; `ok`: `false`; \}\>

##### tool

> **tool**: () => [`ToolDefinition`](list-detail.md#tooldefinition)

###### Returns

[`ToolDefinition`](list-detail.md#tooldefinition)

***

### defineCommands()

> **defineCommands**(`config`): [`PaletteConfig`](#paletteconfig)

#### Parameters

##### config

[`PaletteConfig`](#paletteconfig)

#### Returns

[`PaletteConfig`](#paletteconfig)

***

### rankCommands()

> **rankCommands**(`commands`, `query`): [`Command`](#command)[]

Rank commands for a query: every word must appear in the label or keywords. Label matches
beat keyword matches, a label that starts with the query beats one with a word that does, which
beats a match in the middle. Ties keep the configured order.

#### Parameters

##### commands

[`Command`](#command)[]

##### query

`string`

#### Returns

[`Command`](#command)[]

***

### setupCommandPalette()

> **setupCommandPalette**(`config`): [`Palette`](#palette)

A command palette in a native modal <dialog>: the browser contains focus, closes on Escape and
makes the page inert. Inside, a labelled combobox searches the commands; the list is always
shown, the best match is highlighted (so typing then Enter runs it), arrows move, and the
number of matches is announced. Running a command closes the palette and returns focus to what
had it, unless the command moved focus itself. Unstyled except trope-palette* classes.

#### Parameters

##### config

[`PaletteConfig`](#paletteconfig)

#### Returns

[`Palette`](#palette)
