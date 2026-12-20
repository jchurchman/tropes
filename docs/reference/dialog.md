[**tropes**](index.md)

***

[tropes](index.md) / dialog

# dialog

## Interfaces

### ConfirmOptions

#### Properties

##### cancelLabel?

> `optional` **cancelLabel?**: `string`

##### confirmLabel?

> `optional` **confirmLabel?**: `string`

##### destructive?

> `optional` **destructive?**: `boolean`

Styles the confirm button as dangerous and puts initial focus on Cancel.

##### message?

> `optional` **message?**: `string`

##### title

> **title**: `string`

***

### DialogAction

#### Type Parameters

##### Value

`Value`

#### Properties

##### autofocus?

> `optional` **autofocus?**: `boolean`

Gets focus when the dialog opens. Default: the first non-danger action.

##### label

> **label**: `string`

##### value

> **value**: `Value`

##### variant?

> `optional` **variant?**: `"primary"` \| `"danger"`

"danger" marks destructive actions (styling hook, and they never get initial focus).

***

### DialogConfig

#### Type Parameters

##### Value

`Value`

#### Properties

##### actions

> **actions**: [`DialogAction`](#dialogaction)\<`Value`\>[]

##### body?

> `optional` **body?**: `string` \| `Node`

Text or nodes under the title; becomes the dialog's accessible description.

##### className?

> `optional` **className?**: `string`

Extra class on the <dialog>, for styling variants.

##### dismissValue?

> `optional` **dismissValue?**: `Value`

What Escape or a click on the backdrop resolves to. Omit to make the dialog undismissable
that way (Escape is then ignored and only the actions close it).

##### title

> **title**: `string`

***

### PromptOptions

#### Properties

##### autocomplete?

> `optional` **autocomplete?**: `string`

##### cancelLabel?

> `optional` **cancelLabel?**: `string`

##### defaultValue?

> `optional` **defaultValue?**: `string`

##### label

> **label**: `string`

The input's visible label.

##### message?

> `optional` **message?**: `string`

##### submitLabel?

> `optional` **submitLabel?**: `string`

##### title

> **title**: `string`

##### type?

> `optional` **type?**: `"number"` \| `"email"` \| `"password"` \| `"text"` \| `"url"`

##### validate?

> `optional` **validate?**: (`value`) => `string` \| `undefined`

Return an error message to keep the dialog open, or nothing to accept.

###### Parameters

###### value

`string`

###### Returns

`string` \| `undefined`

## Functions

### alert()

> **alert**(`options`): `Promise`\<`void`\>

Shows a message with one button. Resolves when it closes, however it closes.

#### Parameters

##### options

###### message?

`string`

###### okLabel?

`string`

###### title

`string`

#### Returns

`Promise`\<`void`\>

***

### confirm()

> **confirm**(`options`): `Promise`\<`boolean`\>

Resolves true if the user confirms; false for Cancel, Escape or a backdrop click.

#### Parameters

##### options

[`ConfirmOptions`](#confirmoptions)

#### Returns

`Promise`\<`boolean`\>

***

### openDialog()

> **openDialog**\<`Value`\>(`config`, `extra?`): `Promise`\<`Value`\>

Open a modal <dialog> and resolve with the value of the action the user picks. Native
showModal() supplies focus containment, Escape, the inert background and top-layer stacking;
this adds labelling, safe initial focus, backdrop dismissal, focus return to whatever was
focused before, and removal from the page afterwards. Unstyled except trope-dialog* classes.

#### Type Parameters

##### Value

`Value`

#### Parameters

##### config

[`DialogConfig`](#dialogconfig)\<`Value`\>

##### extra?

`Node`

#### Returns

`Promise`\<`Value`\>

***

### prompt()

> **prompt**(`options`): `Promise`\<`string` \| `null`\>

Asks for one value. Resolves with the text, or null for Cancel, Escape or a backdrop click.

#### Parameters

##### options

[`PromptOptions`](#promptoptions)

#### Returns

`Promise`\<`string` \| `null`\>
