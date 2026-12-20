[**tropes**](index.md)

***

[tropes](index.md) / toast

# toast

## Interfaces

### ToastOptions

#### Properties

##### action?

> `optional` **action?**: `object`

A button in the toast, e.g. Undo. Pressing it closes the toast.

###### label

> **label**: `string`

###### onAction

> **onAction**: () => `void`

###### Returns

`void`

##### duration?

> `optional` **duration?**: `number` \| `"persistent"`

Milliseconds on screen, or "persistent". Default: 6 seconds plus time to read long messages;
persistent for errors and for toasts with an action.

##### kind?

> `optional` **kind?**: [`ToastKind`](#toastkind)

"error" is announced at once (assertive) and stays until dismissed. Default "info".

***

### ToastSettings

#### Properties

##### container?

> `optional` **container?**: `HTMLElement`

Where the region goes. Default document.body.

##### dismissLabel?

> `optional` **dismissLabel?**: `string`

Accessible name of each toast's close button. Default "Dismiss notification".

##### label?

> `optional` **label?**: `string`

Names the region that holds toasts. Default "Notifications".

##### max?

> `optional` **max?**: `number`

Toasts shown at once; the rest wait their turn. Default 3.

## Type Aliases

### ToastHandle

> **ToastHandle** = `Promise`\<[`ToastResult`](#toastresult)\> & `object`

Resolves with how the toast closed; `dismiss()` closes it early.

#### Type Declaration

##### dismiss()

> **dismiss**(): `void`

###### Returns

`void`

***

### ToastKind

> **ToastKind** = `"info"` \| `"success"` \| `"error"`

***

### ToastResult

> **ToastResult** = `"timeout"` \| `"dismiss"` \| `"action"`

## Functions

### setupToasts()

> **setupToasts**(`settings?`): `void`

Create the toast region now (it's created on the first toast otherwise). Screen readers only
announce changes to live regions that already exist, so calling this at startup makes the very
first toast reliable.

#### Parameters

##### settings?

[`ToastSettings`](#toastsettings) = `{}`

#### Returns

`void`

***

### teardownToasts()

> **teardownToasts**(): `void`

Remove the region and every toast (each resolves "dismiss").

#### Returns

`void`

***

### toast()

> **toast**(`message`, `options?`): [`ToastHandle`](#toasthandle)

Show a short message without taking focus. Info and success are announced politely when the
screen reader is free; errors at once. Returns a promise of how it closed, with `dismiss()`.

#### Parameters

##### message

`string`

##### options?

[`ToastOptions`](#toastoptions) = `{}`

#### Returns

[`ToastHandle`](#toasthandle)
