[**tropes**](index.md)

***

[tropes](index.md) / detail

# detail

## Classes

### TropeDetailElement

<trope-detail>: one item on its own page. Give it a config, then set `item` (and `error`) from
your app. Renders into light DOM. Call focus() when your app navigates to it.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeDetailElement**(): [`TropeDetailElement`](#tropedetailelement)

###### Returns

[`TropeDetailElement`](#tropedetailelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`DetailConfig`](#detailconfig)\<`any`, `string`\> \| `undefined`

###### Returns

[`DetailConfig`](#detailconfig)\<`any`, `string`\> \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`DetailConfig`](#detailconfig)\<`any`, `string`\> \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`DetailController`](#detailcontroller)\<`any`\> \| `undefined`

###### Returns

[`DetailController`](#detailcontroller)\<`any`\> \| `undefined`

##### error

###### Get Signature

> **get** **error**(): `string` \| `undefined`

A message to show, e.g. that loading failed. Undefined clears it.

###### Returns

`string` \| `undefined`

###### Set Signature

> **set** **error**(`message`): `void`

###### Parameters

###### message

`string` \| `undefined`

###### Returns

`void`

##### item

###### Get Signature

> **get** **item**(): `any`

The app's item. Undefined means it's still loading, and null that there's no such item. Set a
new object when it changes: the same one again does nothing, and tropes never changes it.

###### Returns

`any`

###### Set Signature

> **set** **item**(`item`): `void`

###### Parameters

###### item

`unknown`

###### Returns

`void`

##### renderer

###### Get Signature

> **get** **renderer**(): [`DetailRenderer`](#detailrenderer)

###### Returns

[`DetailRenderer`](#detailrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`DetailRenderer`](#detailrenderer)

###### Returns

`void`

##### unsaved

###### Get Signature

> **get** **unsaved**(): `boolean`

Whether leaving now would lose changes in the edit form. False while they're being saved, and after.

###### Returns

`boolean`

#### Methods

##### connectedCallback()

> **connectedCallback**(): `void`

###### Returns

`void`

##### disconnectedCallback()

> **disconnectedCallback**(): `void`

###### Returns

`void`

##### focus()

> **focus**(): `void`

Move focus to the item's heading, now or once the item arrives; call it after your app navigates
here. Drawing the element never moves focus by itself, since on a fresh page load it shouldn't.

###### Returns

`void`

###### Overrides

`BaseElement.focus`

## Interfaces

### DetailConfig

How one item is shown: shared by `<trope-detail>` and list-detail's detail view.

#### Extends

- `Pick`\<[`CollectionConfig`](list-detail.md#collectionconfig)\<`Item`, `Computed`\>, `"name"` \| `"description"` \| `"id"` \| `"fields"`\>
- [`DetailContent`](#detailcontent)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### back?

> `optional` **back?**: `object`

A link above the item, e.g. back to the board it was opened from.

###### href

> **href**: `string`

###### label

> **label**: `string`

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`description`](list-detail.md#description)

##### detail?

> `optional` **detail?**: `object`

###### body?

> `optional` **body?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

A field shown as the detail's main content, right under the heading and without a label,
e.g. an article's body. It's left out of the default `fields`.

###### fields?

> `optional` **fields?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Fields shown in the detail view, in order. Default: every field except the id, title and body.

###### Inherited from

[`DetailContent`](#detailcontent).[`detail`](#detail-1)

##### edit?

> `optional` **edit?**: [`EditConfig`](list-detail.md#editconfig)\<`Item`, `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>\>

Adds an Edit button that swaps the fields for a form.

###### Inherited from

[`DetailContent`](#detailcontent).[`edit`](#edit-1)

##### fields

> **fields**: [`FieldDef`](list-detail.md#fielddef)\<`Item`, `Computed`\>[]

###### Inherited from

`Pick.fields`

##### heading?

> `optional` **heading?**: [`HeadingLevel`](list-detail.md#headinglevel)

The level of the item's heading, and of the "doesn't exist" heading. Default 2.

###### Inherited from

[`DetailContent`](#detailcontent).[`heading`](#heading-1)

##### id

> **id**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Key of the field holding each item's unique, URL-safe id.

###### Inherited from

`Pick.id`

##### labels?

> `optional` **labels?**: `Partial`\<[`DetailLabels`](#detaillabels)\>

##### name

> **name**: `object`

What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s".

###### plural?

> `optional` **plural?**: `string`

###### singular

> **singular**: `string`

###### Inherited from

`Pick.name`

##### onNavigate?

> `optional` **onNavigate?**: (`href`) => `void`

Called with the href when someone clicks the back link; pass it to your router. Without it the
browser follows the link. New-tab clicks are always the browser's.

###### Parameters

###### href

`string`

###### Returns

`void`

##### onUnsaved?

> `optional` **onUnsaved?**: (`unsaved`) => `void`

Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

###### Inherited from

[`DetailContent`](#detailcontent).[`onUnsaved`](#onunsaved-1)

##### title

> **title**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Field shown as the item's heading.

***

### DetailContent

How one item is shown: shared by `<trope-detail>` and list-detail's detail view.

#### Extended by

- [`ListDetailConfig`](list-detail.md#listdetailconfig)
- [`DetailConfig`](#detailconfig)

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### detail?

> `optional` **detail?**: `object`

###### body?

> `optional` **body?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

A field shown as the detail's main content, right under the heading and without a label,
e.g. an article's body. It's left out of the default `fields`.

###### fields?

> `optional` **fields?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Fields shown in the detail view, in order. Default: every field except the id, title and body.

##### edit?

> `optional` **edit?**: [`EditConfig`](list-detail.md#editconfig)\<`Item`, `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>\>

Adds an Edit button that swaps the fields for a form.

##### heading?

> `optional` **heading?**: [`HeadingLevel`](list-detail.md#headinglevel)

The level of the item's heading, and of the "doesn't exist" heading. Default 2.

##### onUnsaved?

> `optional` **onUnsaved?**: (`unsaved`) => `void`

Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

***

### DetailController

#### Type Parameters

##### Item

`Item`

#### Properties

##### config

> `readonly` **config**: [`DetailConfig`](#detailconfig)\<`Item`, `string`\>

##### resolved

> `readonly` **resolved**: [`ResolvedDetail`](#resolveddetail)\<`Item`\>

#### Methods

##### cancelEditing()

> **cancelEditing**(): `Promise`\<`void`\>

The edit form's Cancel: ends editing, after config.edit.confirmDiscard agrees if there are changes.

###### Returns

`Promise`\<`void`\>

##### edit()

> **edit**(): `void`

Start editing (needs config.edit).

###### Returns

`void`

##### getState()

> **getState**(): [`DetailState`](#detailstate)\<`Item`\>

###### Returns

[`DetailState`](#detailstate)\<`Item`\>

##### save()

> **save**(`values`): `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

Save the edit form's values through config.edit.onSave. Errors it returns go back to the form.

###### Parameters

###### values

[`Values`](form.md#values-1)

###### Returns

`Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

##### setError()

> **setError**(`message`): `void`

###### Parameters

###### message

`string` \| `undefined`

###### Returns

`void`

##### setItem()

> **setItem**(`item`): `void`

The app's item: undefined while loading, null if there's no such item. An open edit form stays, unless it was for another item.

###### Parameters

###### item

`Item` \| `null` \| `undefined`

###### Returns

`void`

##### setUnsaved()

> **setUnsaved**(`unsaved`): `void`

A renderer says when its edit form's `unsaved` changes.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

##### stopEditing()

> **stopEditing**(): `void`

End editing now, dropping any changes.

###### Returns

`void`

##### subscribe()

> **subscribe**(`listener`): () => `void`

###### Parameters

###### listener

(`state`) => `void`

###### Returns

() => `void`

***

### DetailLabels

#### Properties

##### edit

> **edit**: `string`

##### loading

> **loading**: `string`

##### notFound

> **notFound**: `string`

##### save

> **save**: `string`

##### saved

> **saved**: `string`

##### saving

> **saving**: `string`

The Save button while onSave runs.

***

### DetailRenderer

An adapter that draws a detail controller into a host element. Semantic HTML is the first;
component-library renderers implement the same shape.

#### Methods

##### mount()

> **mount**\<`Item`\>(`host`, `controller`): [`MountedDetail`](list-detail.md#mounteddetail)

###### Type Parameters

###### Item

`Item`

###### Parameters

###### host

`HTMLElement`

###### controller

[`DetailController`](#detailcontroller)\<`Item`\>

###### Returns

[`MountedDetail`](list-detail.md#mounteddetail)

***

### DetailState

#### Type Parameters

##### Item

`Item`

#### Properties

##### editing

> **editing**: `boolean`

The item is being edited.

##### error?

> `optional` **error?**: `string`

A message from the app, e.g. that loading failed.

##### item?

> `optional` **item?**: `Item`

##### notice?

> `optional` **notice?**: `string`

A short message about the last action, e.g. "Saved.", for a status region.

##### status

> **status**: `"loading"` \| `"ready"` \| `"missing"`

"loading" until the app sets the item, "missing" when it set null.

##### unsaved

> **unsaved**: `boolean`

The edit form has changes. False while onSave runs, so the app can navigate there; true again if it fails.

***

### ResolvedDetail

#### Extends

- [`ResolvedCollection`](list-detail.md#resolvedcollection)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Properties

##### body?

> `optional` **body?**: [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>

##### detailFields

> **detailFields**: [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>[]

##### edit?

> `optional` **edit?**: [`EditConfig`](list-detail.md#editconfig)\<`Item`, `string`\>

##### fields

> **fields**: `Map`\<`string`, [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>\>

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`fields`](list-detail.md#fields-3)

##### heading

> **heading**: [`HeadingLevel`](list-detail.md#headinglevel)

##### id

> **id**: `string`

##### labels

> **labels**: [`DetailLabels`](#detaillabels)

##### plural

> **plural**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`plural`](list-detail.md#plural)

##### singular

> **singular**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`singular`](list-detail.md#singular)

##### title

> **title**: [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>

#### Methods

##### field()

> **field**(`key`): [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>

Look up a field by key; throws a clear error for unknown keys.

###### Parameters

###### key

`string`

###### Returns

[`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`field`](list-detail.md#field)

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`DetailRenderer`](#detailrenderer)

Plain semantic HTML: an <article> with an optional back link, the app's error, a status line for
"Saved.", then the item (see detailView). Drawing never moves focus; focus() does, and editing
moves it into the form and back to the Edit button. Unstyled except trope-detail* class names.

## Functions

### createDetailController()

> **createDetailController**\<`Item`\>(`config`): [`DetailController`](#detailcontroller)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`DetailConfig`](#detailconfig)\<`Item`, `string`\>

#### Returns

[`DetailController`](#detailcontroller)\<`Item`\>

***

### defineDetail()

> **defineDetail**\<`Item`, `Computed`, `F`\>(`config`): [`DetailConfig`](#detailconfig)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

##### F

`F` *extends* [`EditFields`](list-detail.md#editfields) = [`EditFields`](list-detail.md#editfields)

#### Parameters

##### config

`Omit`\<[`DetailConfig`](#detailconfig)\<`Item`, `Computed`\>, `"edit"`\> & `object`

#### Returns

[`DetailConfig`](#detailconfig)\<`Item`, `Computed`\>

***

### defineDetailElement()

> **defineDetailElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-detail"`

#### Returns

`void`

***

### resolveDetail()

> **resolveDetail**\<`Item`\>(`config`): [`ResolvedDetail`](#resolveddetail)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`DetailConfig`](#detailconfig)\<`Item`, `string`\>

#### Returns

[`ResolvedDetail`](#resolveddetail)\<`Item`\>

## References

### CollectionConfig

Re-exports [CollectionConfig](list-detail.md#collectionconfig)

***

### defineEdit

Re-exports [defineEdit](list-detail.md#defineedit)

***

### EditConfig

Re-exports [EditConfig](list-detail.md#editconfig)

***

### EditField

Re-exports [EditField](list-detail.md#editfield)

***

### EditFieldGroup

Re-exports [EditFieldGroup](list-detail.md#editfieldgroup)

***

### EditFields

Re-exports [EditFields](list-detail.md#editfields)

***

### EditFor

Re-exports [EditFor](list-detail.md#editfor)

***

### FieldDef

Re-exports [FieldDef](list-detail.md#fielddef)

***

### FieldKey

Re-exports [FieldKey](list-detail.md#fieldkey)

***

### FieldType

Re-exports [FieldType](list-detail.md#fieldtype)

***

### HeadingLevel

Re-exports [HeadingLevel](list-detail.md#headinglevel)

***

### MountedDetail

Re-exports [MountedDetail](list-detail.md#mounteddetail)

***

### Option

Re-exports [Option](list-detail.md#option)

***

### ResolvedField

Re-exports [ResolvedField](list-detail.md#resolvedfield)
