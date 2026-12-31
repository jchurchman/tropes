[**tropes**](index.md)

***

[tropes](index.md) / list-detail

# list-detail

## Classes

### TropeListDetailElement

<trope-list-detail>: give it a config (and optionally a renderer) as properties, and set `items`
and `openId` from your app. Renders into light DOM. It never reads or changes the URL: clicks go
to the config's `onNavigate`.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeListDetailElement**(): [`TropeListDetailElement`](#tropelistdetailelement)

###### Returns

[`TropeListDetailElement`](#tropelistdetailelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`ListDetailConfig`](#listdetailconfig)\<`any`, `string`\> \| `undefined`

###### Returns

[`ListDetailConfig`](#listdetailconfig)\<`any`, `string`\> \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`ListDetailConfig`](#listdetailconfig)\<`any`, `string`\> \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`ListDetailController`](#listdetailcontroller)\<`any`\> \| `undefined`

###### Returns

[`ListDetailController`](#listdetailcontroller)\<`any`\> \| `undefined`

##### error

###### Get Signature

> **get** **error**(): `string` \| `undefined`

A message to show when loading failed. Any items already on screen stay. Undefined clears it.

###### Returns

`string` \| `undefined`

###### Set Signature

> **set** **error**(`message`): `void`

###### Parameters

###### message

`string` \| `undefined`

###### Returns

`void`

##### items

###### Get Signature

> **get** **items**(): readonly `any`[] \| `undefined`

The app's data. Set a new array whenever it changes: the element redraws and keeps what the
person was doing (setting the same array again does nothing). Undefined means it's still
loading, unless the config has `items` of its own. tropes never changes the array.

###### Returns

readonly `any`[] \| `undefined`

###### Set Signature

> **set** **items**(`items`): `void`

###### Parameters

###### items

readonly `any`[] \| `undefined`

###### Returns

`void`

##### openId

###### Get Signature

> **get** **openId**(): `string` \| `null` \| `undefined`

The open item's id, or null for the list. Set it from your URL, on load and whenever it changes.
An id that isn't in `items` shows "doesn't exist" once they've loaded.

###### Returns

`string` \| `null` \| `undefined`

###### Set Signature

> **set** **openId**(`id`): `void`

###### Parameters

###### id

`string` \| `null` \| `undefined`

###### Returns

`void`

##### query

###### Get Signature

> **get** **query**(): [`Query`](#query-2) \| `undefined`

The search and filters to show. With `onQuery` in the config your app holds them: set this each time
onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.

###### Returns

[`Query`](#query-2) \| `undefined`

###### Set Signature

> **set** **query**(`query`): `void`

###### Parameters

###### query

[`Query`](#query-2) \| `undefined`

###### Returns

`void`

##### renderer

###### Get Signature

> **get** **renderer**(): [`ListDetailRenderer`](#listdetailrenderer)

###### Returns

[`ListDetailRenderer`](#listdetailrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`ListDetailRenderer`](#listdetailrenderer)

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

Move focus to the open item's heading (once it has loaded), or to the list. Call it when your
router mounts the element during in-app navigation; changes to `openId` after the first move
focus by themselves.

###### Returns

`void`

###### Overrides

`BaseElement.focus`

## Interfaces

### AgentTools

#### Properties

##### itemSchema

> **itemSchema**: [`JsonSchema`](#jsonschema)

JSON Schema for one full item, as get_<singular> returns it.

##### tools

> **tools**: [`ToolDefinition`](#tooldefinition)[]

#### Methods

##### call()

> **call**(`name`, `args`): `Promise`\<`unknown`\>

Run a tool by name with the arguments an agent sent.

###### Parameters

###### name

`string`

###### args

`Record`\<`string`, `unknown`\>

###### Returns

`Promise`\<`unknown`\>

***

### CollectionConfig

A described set of items. The base every data trope (list-detail, table) builds on, and what
the agent tools read.

#### Extended by

- [`ListDetailConfig`](#listdetailconfig)
- [`TableConfig`](table.md#tableconfig)
- [`BoardConfig`](board.md#boardconfig)

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`, `Computed`\>[]

##### filtering?

> `optional` **filtering?**: `"source"` \| `"local"`

Who searches, filters and sorts. "local" (default): tropes does, in the browser, on whatever
`items` returns. "source": your `items` function already did, so tropes shows its results as
they are and asks again whenever the query changes.

##### filters?

> `optional` **filters?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Fields offered as dropdown filters.

##### id

> **id**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

Key of the field holding each item's unique, URL-safe id.

##### items?

> `optional` **items?**: readonly `Item`[] \| ((`query`) => readonly `Item`[] \| `Promise`\<readonly `Item`[]\>)

The items, if they never change, or a function that returns them for a query ({ text, filters,
sort }). Leave this out when your app holds the data, and set the element's `items` property
instead. Agent tools need it here. See `filtering` for who applies the query.

##### name

> **name**: `object`

What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s".

###### plural?

> `optional` **plural?**: `string`

###### singular

> **singular**: `string`

##### search?

> `optional` **search?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Fields the search box looks in. Omit for no search box.

***

### EditConfig

#### Type Parameters

##### Item

`Item`

##### Name

`Name` *extends* `string` = `string`

#### Properties

##### confirmDiscard?

> `optional` **confirmDiscard?**: (`item`) => `boolean` \| `Promise`\<`boolean`\>

Called when someone cancels with unsaved changes. Return true to drop them, or false to keep
editing. Without it, Cancel always drops them.

###### Parameters

###### item

`Item`

###### Returns

`boolean` \| `Promise`\<`boolean`\>

##### fields?

> `optional` **fields?**: ([`EditField`](#editfield)\<`Name`\> \| [`EditFieldGroup`](#editfieldgroup)\<`Name`\>)[]

The edit form's fields (the form trope's field specs). Each is named after one of the item's fields,
which prefills it, or marked `formOnly: true`. Default: the
title, the body, then each detail field (never the id), by type: text, textarea for longtext, number, date, url for
url and image, checkbox for boolean, and comma-separated text for tags.

##### onSave

> **onSave**: (`item`, `values`) => `void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \} \| `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \}\>

Save the changes: tropes doesn't. Return errors to show them in the form; return
`{ item }` with the updated item to show it at once; return nothing and set the new item yourself.

###### Parameters

###### item

`Item`

###### values

[`Values`](form.md#values-1)

###### Returns

`void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \} \| `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \}\>

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](auth/index.md#standardschemav1)\<`unknown`, `unknown`\>

Extra validation over the form's values.

***

### FieldDef

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents (goes into tool and JSON schemas).

##### key

> **key**: [`FieldKey`](#fieldkey)\<`Item`, `Computed`\>

Property name on the item, or a unique name for a field that `value` computes. List computed
names as the second type argument: `CollectionConfig<Batch, "age">`.

##### label?

> `optional` **label?**: `string`

##### options?

> `optional` **options?**: readonly (`string` \| [`Option`](#option))[]

The values this field can hold, with the label to show for each, in order. The label is what
people see and can search for; the order is used for sorting, filters and the edit form; agents
get the stored values. A plain string is its own label. Values that aren't listed still show.

##### render?

> `optional` **render?**: (`value`, `item`) => `string` \| `Node`

Draw the value yourself instead of by `type` (which still describes it to agents). Return
a node or text; it's inserted as-is, so only return HTML you trust.

###### Parameters

###### value

`unknown`

###### item

`Item`

###### Returns

`string` \| `Node`

##### type?

> `optional` **type?**: [`FieldType`](#fieldtype)

How to display and describe the value. Default "text".

##### value?

> `optional` **value?**: (`item`) => `unknown`

Compute the value instead of reading item[key].

###### Parameters

###### item

`Item`

###### Returns

`unknown`

***

### ListDetailConfig

A described set of items. The base every data trope (list-detail, table) builds on, and what
the agent tools read.

#### Extends

- [`CollectionConfig`](#collectionconfig)\<`Item`, `Computed`\>
- [`DetailContent`](detail.md#detailcontent)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`description`](#description)

##### detail?

> `optional` **detail?**: `object`

###### body?

> `optional` **body?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

A field shown as the detail's main content, right under the heading and without a label,
e.g. an article's body. It's left out of the default `fields`.

###### fields?

> `optional` **fields?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Fields shown in the detail view, in order. Default: every field except the id, title and body.

###### Inherited from

[`DetailContent`](detail.md#detailcontent).[`detail`](detail.md#detail-1)

##### edit?

> `optional` **edit?**: [`EditConfig`](#editconfig)\<`Item`, `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>\>

Adds an Edit button that swaps the fields for a form.

###### Inherited from

[`DetailContent`](detail.md#detailcontent).[`edit`](detail.md#edit-1)

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`, `Computed`\>[]

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`fields`](#fields)

##### filtering?

> `optional` **filtering?**: `"source"` \| `"local"`

Who searches, filters and sorts. "local" (default): tropes does, in the browser, on whatever
`items` returns. "source": your `items` function already did, so tropes shows its results as
they are and asks again whenever the query changes.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`filtering`](#filtering)

##### filters?

> `optional` **filters?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Fields offered as dropdown filters.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`filters`](#filters)

##### heading?

> `optional` **heading?**: [`HeadingLevel`](#headinglevel)

The level of the item's heading, and of the "doesn't exist" heading. Default 2.

###### Inherited from

[`DetailContent`](detail.md#detailcontent).[`heading`](detail.md#heading-1)

##### id

> **id**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

Key of the field holding each item's unique, URL-safe id.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`id`](#id)

##### itemHref

> **itemHref**: (`id`) => `string`

The URL that shows an item, or the list for null. Your app decides what its URLs look like.

###### Parameters

###### id

`string` \| `null`

###### Returns

`string`

##### items?

> `optional` **items?**: readonly `Item`[] \| ((`query`) => readonly `Item`[] \| `Promise`\<readonly `Item`[]\>)

The items, if they never change, or a function that returns them for a query ({ text, filters,
sort }). Leave this out when your app holds the data, and set the element's `items` property
instead. Agent tools need it here. See `filtering` for who applies the query.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`items`](#items-1)

##### labels?

> `optional` **labels?**: `Partial`\<[`ListDetailLabels`](#listdetaillabels)\>

##### list

> **list**: `object`

###### image?

> `optional` **image?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

###### meta?

> `optional` **meta?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Small extra fields under the title, e.g. year and tags.

###### sort?

> `optional` **sort?**: [`Sort`](#sort-1)\<`NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>\>

###### subtitle?

> `optional` **subtitle?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

###### title

> **title**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>

Field shown as each row's name.

##### name

> **name**: `object`

What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s".

###### plural?

> `optional` **plural?**: `string`

###### singular

> **singular**: `string`

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`name`](#name)

##### onNavigate?

> `optional` **onNavigate?**: (`href`) => `void`

Called with the href when someone opens an item or goes back to the list; pass it to your router,
then set the element's `openId`. Without it the browser follows the link. New-tab clicks are
always the browser's.

###### Parameters

###### href

`string`

###### Returns

`void`

##### onQuery?

> `optional` **onQuery?**: (`query`) => `void`

Hands the search and filters to your app. Called with the whole query when someone changes part of it;
nothing changes on screen until you set the element's `query`. Without it, the element keeps them
itself, and forgets them when it leaves the page.

###### Parameters

###### query

[`FullQuery`](#fullquery)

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

[`DetailContent`](detail.md#detailcontent).[`onUnsaved`](detail.md#onunsaved-1)

##### search?

> `optional` **search?**: `NoInfer`\<[`FieldKey`](#fieldkey)\<`Item`, `Computed`\>\>[]

Fields the search box looks in. Omit for no search box.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`search`](#search)

***

### ListDetailController

#### Type Parameters

##### Item

`Item`

#### Properties

##### resolved

> `readonly` **resolved**: [`ResolvedConfig`](#resolvedconfig)\<`Item`\>

#### Methods

##### asked()

> **asked**(): [`FullQuery`](#fullquery)

The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet.

###### Returns

[`FullQuery`](#fullquery)

##### cancelEditing()

> **cancelEditing**(): `Promise`\<`void`\>

The edit form's Cancel: ends editing, after config.edit.confirmDiscard agrees if there are changes.

###### Returns

`Promise`\<`void`\>

##### edit()

> **edit**(): `void`

Start editing the open item (needs config.edit).

###### Returns

`void`

##### getState()

> **getState**(): [`ListDetailState`](#listdetailstate)\<`Item`\>

###### Returns

[`ListDetailState`](#listdetailstate)\<`Item`\>

##### idOf()

> **idOf**(`item`): `string`

###### Parameters

###### item

`Item`

###### Returns

`string`

##### load()

> **load**(): `Promise`\<`void`\>

Ask the config's `items`. The element does this when the app hasn't set its `items` property.

###### Returns

`Promise`\<`void`\>

##### openItem()

> **openItem**(): `Item` \| `undefined`

The open item, or undefined if none is open or the id matches nothing.

###### Returns

`Item` \| `undefined`

##### options()

> **options**(`key`): `string`[]

Distinct values of a field, for filter dropdowns. With filtering "source", from the unfiltered list.

###### Parameters

###### key

`string`

###### Returns

`string`[]

##### save()

> **save**(`values`): `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

Save the edit form's values through config.edit.onSave. Errors it returns are handed back for
the form to show; otherwise editing ends and the list updates.

###### Parameters

###### values

`Record`\<`string`, `unknown`\>

###### Returns

`Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

##### setError()

> **setError**(`message`): `void`

###### Parameters

###### message

`string` \| `undefined`

###### Returns

`void`

##### setFilter()

> **setFilter**(`key`, `value`): `void`

###### Parameters

###### key

`string`

###### value

`string`

###### Returns

`void`

##### setItems()

> **setItems**(`items`): `void`

Show the app's items, keeping search, filters, the open item and an edit form. Undefined means loading.

###### Parameters

###### items

readonly `Item`[] \| `undefined`

###### Returns

`void`

##### setOpenId()

> **setOpenId**(`id`): `void`

Show an item, or the list for null. The app calls this (through `openId`) when its URL changes.

###### Parameters

###### id

`string` \| `null` \| `undefined`

###### Returns

`void`

##### setQuery()

> **setQuery**(`query`): `void`

The app says which search and filters to show: see `onQuery`. Undefined is the whole list.

###### Parameters

###### query

[`Query`](#query-2) \| `undefined`

###### Returns

`void`

##### setText()

> **setText**(`text`): `void`

###### Parameters

###### text

`string`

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

##### visible()

> **visible**(): `Item`[]

Items after search, filters and sort.

###### Returns

`Item`[]

***

### ListDetailLabels

#### Properties

##### allOption

> **allOption**: `string`

##### back

> **back**: `string`

##### count

> **count**: (`n`, `singular`, `plural`) => `string`

###### Parameters

###### n

`number`

###### singular

`string`

###### plural

`string`

###### Returns

`string`

##### edit

> **edit**: `string`

##### empty

> **empty**: `string`

##### loadFailed

> **loadFailed**: `string`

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

##### search

> **search**: `string`

***

### ListDetailRenderer

An adapter that draws a list-detail controller into a host element. Returns `focus()`, for the open
item's heading or the list, and `unmount()`. Semantic HTML is the first; component-library renderers implement the
same shape.

#### Methods

##### mount()

> **mount**\<`Item`\>(`host`, `controller`): [`MountedDetail`](#mounteddetail)

###### Type Parameters

###### Item

`Item`

###### Parameters

###### host

`HTMLElement`

###### controller

[`ListDetailController`](#listdetailcontroller)\<`Item`\>

###### Returns

[`MountedDetail`](#mounteddetail)

***

### ListDetailState

#### Type Parameters

##### Item

`Item`

#### Properties

##### editing

> **editing**: `boolean`

The open item is being edited.

##### error?

> `optional` **error?**: `string`

A message from the app about loading, shown along with whatever items there are.

##### items

> **items**: readonly `Item`[]

The app's items, or what the config's `items` last returned.

##### notice?

> `optional` **notice?**: `string`

A short message about the last action, e.g. "Saved.", for a status region.

##### openId

> **openId**: `string` \| `null` \| `undefined`

The open item, or null for the list. Undefined until the app says; the list shows meanwhile.

##### query

> **query**: `object`

###### filters

> **filters**: `Record`\<`string`, `string`\>

###### text

> **text**: `string`

##### status

> **status**: [`LoadStatus`](#loadstatus)

##### unsaved

> **unsaved**: `boolean`

The edit form has changes. False while onSave runs, so the app can navigate there; true again if it fails.

***

### MountedDetail

What a mounted renderer gives back: a way to move focus to it, and to remove it.

#### Methods

##### focus()

> **focus**(): `void`

Focus the heading, now or as soon as the item (or "doesn't exist") is shown.

###### Returns

`void`

##### unmount()

> **unmount**(): `void`

###### Returns

`void`

***

### Option

#### Properties

##### disabled?

> `optional` **disabled?**: `boolean`

Shown in a form, but can't be chosen. A form that opens with it keeps it.

##### label

> **label**: `string`

##### value

> **value**: `string`

***

### Query

#### Extended by

- [`TableQuery`](table.md#tablequery)

#### Properties

##### filters?

> `optional` **filters?**: `Record`\<`string`, `string`\>

field key → required value. Empty strings are ignored.

##### sort?

> `optional` **sort?**: [`Sort`](#sort-1)\<`string`\>

##### text?

> `optional` **text?**: `string`

***

### ResolvedCollection

#### Extended by

- [`ResolvedConfig`](#resolvedconfig)
- [`ResolvedTable`](table.md#resolvedtable)
- [`ResolvedBoard`](board.md#resolvedboard)
- [`ResolvedDetail`](detail.md#resolveddetail)

#### Type Parameters

##### Item

`Item`

#### Properties

##### fields

> **fields**: `Map`\<`string`, [`ResolvedField`](#resolvedfield)\<`Item`\>\>

##### plural

> **plural**: `string`

##### singular

> **singular**: `string`

#### Methods

##### field()

> **field**(`key`): [`ResolvedField`](#resolvedfield)\<`Item`\>

Look up a field by key; throws a clear error for unknown keys.

###### Parameters

###### key

`string`

###### Returns

[`ResolvedField`](#resolvedfield)\<`Item`\>

***

### ResolvedConfig

#### Extends

- [`ResolvedCollection`](#resolvedcollection)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Properties

##### config

> **config**: [`ListDetailConfig`](#listdetailconfig)\<`Item`, `string`\>

##### detailFields

> **detailFields**: [`ResolvedField`](#resolvedfield)\<`Item`\>[]

##### fields

> **fields**: `Map`\<`string`, [`ResolvedField`](#resolvedfield)\<`Item`\>\>

###### Inherited from

[`ResolvedCollection`](#resolvedcollection).[`fields`](#fields-3)

##### labels

> **labels**: [`ListDetailLabels`](#listdetaillabels)

##### plural

> **plural**: `string`

###### Inherited from

[`ResolvedCollection`](#resolvedcollection).[`plural`](#plural)

##### singular

> **singular**: `string`

###### Inherited from

[`ResolvedCollection`](#resolvedcollection).[`singular`](#singular)

##### view

> **view**: [`ResolvedDetail`](detail.md#resolveddetail)\<`Item`\>

The open item's half: what `<trope-detail>` would show for it.

#### Methods

##### field()

> **field**(`key`): [`ResolvedField`](#resolvedfield)\<`Item`\>

Look up a field by key; throws a clear error for unknown keys.

###### Parameters

###### key

`string`

###### Returns

[`ResolvedField`](#resolvedfield)\<`Item`\>

###### Inherited from

[`ResolvedCollection`](#resolvedcollection).[`field`](#field)

***

### ResolvedField

#### Type Parameters

##### Item

`Item`

#### Properties

##### description?

> `optional` **description?**: `string`

##### key

> **key**: `string`

##### label

> **label**: `string`

##### options?

> `optional` **options?**: [`Option`](#option)[]

##### read

> **read**: (`item`) => `unknown`

###### Parameters

###### item

`Item`

###### Returns

`unknown`

##### render?

> `optional` **render?**: (`value`, `item`) => `string` \| `Node`

###### Parameters

###### value

`unknown`

###### item

`Item`

###### Returns

`string` \| `Node`

##### type

> **type**: [`FieldType`](#fieldtype)

***

### Sort

#### Type Parameters

##### Key

`Key` *extends* `string` = `string`

#### Properties

##### direction?

> `optional` **direction?**: `"desc"` \| `"asc"`

##### key

> **key**: `Key`

***

### ToolDefinition

A tool definition in the shape MCP servers use (`inputSchema`). The Anthropic and OpenAI APIs
take the same three things under slightly different keys.

#### Properties

##### description

> **description**: `string`

##### inputSchema

> **inputSchema**: [`JsonSchema`](#jsonschema)

##### name

> **name**: `string`

## Type Aliases

### EditField

> **EditField**\<`Name`\> = [`FieldSpec`](form.md#fieldspec) & `object` \| [`FieldSpec`](form.md#fieldspec) & `FormOnly`

A form field named after one of the item's fields, or marked `formOnly`.

#### Type Parameters

##### Name

`Name` *extends* `string` = `string`

***

### EditFieldGroup

> **EditFieldGroup**\<`Name`\> = `Omit`\<[`FieldGroup`](form.md#fieldgroup), `"fields"`\> & `object`

#### Type Parameters

##### Name

`Name` *extends* `string` = `string`

#### Type Declaration

##### fields

> **fields**: readonly [`EditField`](#editfield)\<`Name`\>[]

***

### EditFields

> **EditFields** = readonly (`LooseField` \| `Omit`\<[`FieldGroup`](form.md#fieldgroup), `"fields"`\> & `object`)[]

An edit form's fields as written in a config: the constraint `defineDetail` and friends infer from.

***

### EditFor

> **EditFor**\<`Item`, `Name`, `F`\> = `Omit`\<[`EditConfig`](#editconfig)\<`NoInfer`\<`Item`\>\>, `"fields"` \| `"onSave"`\> & `object`

`edit` as written inside `defineDetail` and `defineListDetail`, which type `onSave`'s values from `fields`.

#### Type Parameters

##### Item

`Item`

##### Name

`Name` *extends* `string`

##### F

`F` *extends* [`EditFields`](#editfields)

#### Type Declaration

##### fields?

> `optional` **fields?**: `F` & `KnownOptions`\<`F`, `"formOnly"`\> & ([`EditFields`](#editfields) *extends* `F` ? readonly ([`EditField`](#editfield)\<`NoInfer`\<...\>\> \| [`EditFieldGroup`](#editfieldgroup)\<`NoInfer`\<...\>\>)[] : `NamedAfter`\<`F`, `NoInfer`\<`Name`\>\>)

##### onSave

> **onSave**: `OnSave`\<`Item`, `F`\>

***

### FieldKey

> **FieldKey**\<`Item`, `Computed`\> = keyof `Item` & `string` \| `Computed`

A property of the item, or one of the computed fields listed in `Computed`.

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

***

### FieldType

> **FieldType** = `"text"` \| `"longtext"` \| `"number"` \| `"date"` \| `"url"` \| `"image"` \| `"tags"` \| `"boolean"`

***

### FullQuery

> **FullQuery** = `Required`\<`Pick`\<[`Query`](#query-2), `"text"` \| `"filters"`\>\>

A query with every part filled in, as `onQuery` gets it. Filters that aren't in use are left out.

***

### HeadingLevel

> **HeadingLevel** = `1` \| `2` \| `3` \| `4` \| `5` \| `6`

***

### JsonSchema

> **JsonSchema** = `Record`\<`string`, `unknown`\>

JSON Schema, as plain data.

***

### LoadStatus

> **LoadStatus** = `"idle"` \| `"loading"` \| `"ready"` \| `"error"`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`ListDetailRenderer`](#listdetailrenderer)

Plain semantic HTML. The list is a <ul> of real links (so they open in new tabs, work for
crawlers and agents, and degrade without JS); the detail is an <article> with a <dl> of fields.
Focus moves to the detail heading on open and back to the row on close, and focus() moves it there. Unstyled except for
trope-ld* class names the host page can target.

## Functions

### createAgentTools()

> **createAgentTools**\<`Item`\>(`config`): [`AgentTools`](#agenttools)

Agent tools for a list-detail config; list results carry the fields its rows show.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`ListDetailConfig`](#listdetailconfig)\<`Item`, `string`\>

#### Returns

[`AgentTools`](#agenttools)

***

### createListDetailController()

> **createListDetailController**\<`Item`\>(`config`): [`ListDetailController`](#listdetailcontroller)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`ListDetailConfig`](#listdetailconfig)\<`Item`, `string`\>

#### Returns

[`ListDetailController`](#listdetailcontroller)\<`Item`\>

***

### defineEdit()

> **defineEdit**\<`Item`, `F`\>(`edit`): [`EditConfig`](#editconfig)\<`Item`, `OwnNames`\<`F`\[`number`\]\>\>

An edit config whose `onSave` knows its values from `fields`. You only need it when you write the item
type out, as in `defineDetail<Batch>({ ... })`, or keep `edit` apart from the config around it; then write
the item type here too, on `onSave`'s first parameter.

#### Type Parameters

##### Item

`Item`

##### F

`F` *extends* [`EditFields`](#editfields)

#### Parameters

##### edit

`Omit`\<[`EditConfig`](#editconfig)\<`Item`, `string`\>, `"fields"` \| `"onSave"`\> & `object`

#### Returns

[`EditConfig`](#editconfig)\<`Item`, `OwnNames`\<`F`\[`number`\]\>\>

***

### defineListDetail()

> **defineListDetail**\<`Item`, `Computed`, `F`\>(`config`): [`ListDetailConfig`](#listdetailconfig)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

##### F

`F` *extends* [`EditFields`](#editfields) = [`EditFields`](#editfields)

#### Parameters

##### config

`Omit`\<[`ListDetailConfig`](#listdetailconfig)\<`Item`, `Computed`\>, `"edit"`\> & `object`

#### Returns

[`ListDetailConfig`](#listdetailconfig)\<`Item`, `Computed`\>

***

### defineListDetailElement()

> **defineListDetailElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-list-detail"`

#### Returns

`void`

***

### distinctValues()

> **distinctValues**\<`Item`\>(`field`, `items`): `string`[]

The values to filter by: every option in order, then others found in the items, A to Z.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### field

[`ResolvedField`](#resolvedfield)\<`Item`\>

##### items

readonly `Item`[]

#### Returns

`string`[]

***

### queryItems()

> **queryItems**\<`Item`\>(`config`, `resolved`, `items`, `query`): `Item`[]

Search, filter and sort. Shared by every data trope's UI and by the agent tools, so a person
and an agent asking the same question get the same answer.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`CollectionConfig`](#collectionconfig)\<`Item`, `string`\>

##### resolved

[`ResolvedCollection`](#resolvedcollection)\<`Item`\>

##### items

readonly `Item`[]

##### query

[`Query`](#query-2)

#### Returns

`Item`[]

***

### renderValue()

> **renderValue**\<`Item`\>(`field`, `item`, `title`): `Node` \| `null`

Render one field value as HTML, by its type. Returns null for empty values.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### field

[`ResolvedField`](#resolvedfield)\<`Item`\>

##### item

`Item`

##### title

`string`

#### Returns

`Node` \| `null`

***

### resolveConfig()

> **resolveConfig**\<`Item`\>(`config`): [`ResolvedConfig`](#resolvedconfig)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`ListDetailConfig`](#listdetailconfig)\<`Item`, `string`\>

#### Returns

[`ResolvedConfig`](#resolvedconfig)\<`Item`\>
