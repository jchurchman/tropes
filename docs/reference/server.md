[**tropes**](index.md)

***

[tropes](index.md) / server

# server

## Interfaces

### RenderOptions

#### Properties

##### attributes?

> `optional` **attributes?**: `Record`\<`string`, `string`\>

Attributes for the element itself, such as `class`. Give each trope of a page its own `id` if two share a name.

##### locale?

> `optional` **locale?**: `string`

The language for dates and numbers, such as "en-GB". Default: the server's. In the browser, readers get their own.

***

### ServerProps

What each element can be given on a server: the properties it has in a browser.

#### Properties

##### trope-auth

> **trope-auth**: `object`

###### config

> **config**: [`AuthConfig`](auth/index.md#authconfig)

###### renderer?

> `optional` **renderer?**: [`FormRenderer`](auth/index.md#formrenderer)

##### trope-board

> **trope-board**: `object`

###### config

> **config**: [`BoardConfig`](board.md#boardconfig)\<`any`, `string`\>

###### error?

> `optional` **error?**: `string`

###### items?

> `optional` **items?**: readonly `any`[]

###### query?

> `optional` **query?**: [`Query`](list-detail.md#query-2)

###### renderer?

> `optional` **renderer?**: [`BoardRenderer`](board.md#boardrenderer)

##### trope-detail

> **trope-detail**: `object`

`item`: null shows that it doesn't exist, and undefined that it's loading.

###### config

> **config**: [`DetailConfig`](detail.md#detailconfig)\<`any`, `string`\>

###### error?

> `optional` **error?**: `string`

###### item?

> `optional` **item?**: `unknown`

###### renderer?

> `optional` **renderer?**: [`DetailRenderer`](detail.md#detailrenderer)

##### trope-form

> **trope-form**: `object`

###### config

> **config**: [`FormConfig`](form.md#formconfig)

###### renderer?

> `optional` **renderer?**: [`FormRenderer`](auth/index.md#formrenderer)

##### trope-list-detail

> **trope-list-detail**: `object`

###### config

> **config**: [`ListDetailConfig`](list-detail.md#listdetailconfig)\<`any`, `string`\>

###### error?

> `optional` **error?**: `string`

###### items?

> `optional` **items?**: readonly `any`[]

###### openId?

> `optional` **openId?**: `string` \| `null`

###### query?

> `optional` **query?**: [`Query`](list-detail.md#query-2)

###### renderer?

> `optional` **renderer?**: [`ListDetailRenderer`](list-detail.md#listdetailrenderer)

##### trope-shell

> **trope-shell**: `object`

`current` is the page's URL or path. A server has no address bar to read it from.

###### config

> **config**: [`ShellConfig`](shell.md#shellconfig)

###### current

> **current**: `string`

###### renderer?

> `optional` **renderer?**: [`ShellRenderer`](shell.md#shellrenderer)

##### trope-table

> **trope-table**: `object`

###### config

> **config**: [`TableConfig`](table.md#tableconfig)\<`any`, `string`\>

###### error?

> `optional` **error?**: `string`

###### items?

> `optional` **items?**: readonly `any`[]

###### query?

> `optional` **query?**: [`TableQuery`](table.md#tablequery)

###### renderer?

> `optional` **renderer?**: [`TableRenderer`](table.md#tablerenderer)

##### trope-wizard

> **trope-wizard**: `object`

###### config

> **config**: [`WizardConfig`](wizard.md#wizardconfig)

###### renderer?

> `optional` **renderer?**: [`WizardRenderer`](wizard.md#wizardrenderer)

***

### ShellHtml

A shell's content, as HTML. It's put in as it is, so it has to be safe.

#### Properties

##### actions?

> `optional` **actions?**: `string`

What goes in its header.

##### children?

> `optional` **children?**: `string`

What goes in the shell's <main>.

## Type Aliases

### TropeTag

> **TropeTag** = keyof [`ServerProps`](#serverprops)

## Functions

### renderTrope()

> **renderTrope**\<`Tag`\>(`tag`, `props`, `__namedParameters?`): `string`

One trope as HTML, for a server or a static site build: the same markup the element draws in a
browser, which the element takes over there once it's given its `config`.

#### Type Parameters

##### Tag

`Tag` *extends* keyof [`ServerProps`](#serverprops)

#### Parameters

##### tag

`Tag`

##### props

[`ServerProps`](#serverprops)\[`Tag`\] & (`Tag` *extends* `"trope-shell"` ? [`ShellHtml`](#shellhtml) : `unknown`)

##### \_\_namedParameters?

[`RenderOptions`](#renderoptions) = `{}`

#### Returns

`string`
