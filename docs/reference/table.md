[**tropes**](index.md)

***

[tropes](index.md) / table

# table

## Classes

### TropeTableElement

<trope-table>: give it a config (and optionally a renderer) as properties. Light DOM.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeTableElement**(): [`TropeTableElement`](#tropetableelement)

###### Returns

[`TropeTableElement`](#tropetableelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`TableConfig`](#tableconfig)\<`any`, `string`\> \| `undefined`

###### Returns

[`TableConfig`](#tableconfig)\<`any`, `string`\> \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`TableConfig`](#tableconfig)\<`any`, `string`\> \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`TableController`](#tablecontroller)\<`any`\> \| `undefined`

###### Returns

[`TableController`](#tablecontroller)\<`any`\> \| `undefined`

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

##### query

###### Get Signature

> **get** **query**(): [`TableQuery`](#tablequery) \| `undefined`

The search, filters, sort and page to show. With `onQuery` in the config your app holds them: set this each time
onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.

###### Returns

[`TableQuery`](#tablequery) \| `undefined`

###### Set Signature

> **set** **query**(`query`): `void`

###### Parameters

###### query

[`TableQuery`](#tablequery) \| `undefined`

###### Returns

`void`

##### renderer

###### Get Signature

> **get** **renderer**(): [`TableRenderer`](#tablerenderer)

###### Returns

[`TableRenderer`](#tablerenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`TableRenderer`](#tablerenderer)

###### Returns

`void`

#### Methods

##### connectedCallback()

> **connectedCallback**(): `void`

###### Returns

`void`

##### disconnectedCallback()

> **disconnectedCallback**(): `void`

###### Returns

`void`

## Interfaces

### ResolvedTable

#### Extends

- [`ResolvedCollection`](list-detail.md#resolvedcollection)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Properties

##### columns

> **columns**: [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>[]

##### config

> **config**: [`TableConfig`](#tableconfig)\<`Item`, `string`\>

##### fields

> **fields**: `Map`\<`string`, [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>\>

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`fields`](list-detail.md#fields-3)

##### labels

> **labels**: [`TableLabels`](#tablelabels)

##### plural

> **plural**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`plural`](list-detail.md#plural)

##### rowHeader

> **rowHeader**: [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>

##### singular

> **singular**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`singular`](list-detail.md#singular)

##### sortable

> **sortable**: `Set`\<`string`\>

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

***

### TableConfig

A described set of items. The base every data trope (list-detail, table) builds on, and what
the agent tools read.

#### Extends

- [`CollectionConfig`](list-detail.md#collectionconfig)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Properties

##### columns?

> `optional` **columns?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Field keys shown as columns, in order. Default: every field except the id.

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`description`](list-detail.md#description)

##### fields

> **fields**: [`FieldDef`](list-detail.md#fielddef)\<`Item`, `Computed`\>[]

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`fields`](list-detail.md#fields)

##### filtering?

> `optional` **filtering?**: `"source"` \| `"local"`

Who searches, filters and sorts. "local" (default): tropes does, in the browser, on whatever
`items` returns. "source": your `items` function already did, so tropes shows its results as
they are and asks again whenever the query changes.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`filtering`](list-detail.md#filtering)

##### filters?

> `optional` **filters?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Fields offered as dropdown filters.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`filters`](list-detail.md#filters)

##### id

> **id**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Key of the field holding each item's unique, URL-safe id.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`id`](list-detail.md#id)

##### items?

> `optional` **items?**: readonly `Item`[] \| ((`query`) => readonly `Item`[] \| `Promise`\<readonly `Item`[]\>)

The items, if they never change, or a function that returns them for a query ({ text, filters,
sort }). Leave this out when your app holds the data, and set the element's `items` property
instead. Agent tools need it here. See `filtering` for who applies the query.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`items`](list-detail.md#items-1)

##### labels?

> `optional` **labels?**: `Partial`\<[`TableLabels`](#tablelabels)\>

##### name

> **name**: `object`

What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s".

###### plural?

> `optional` **plural?**: `string`

###### singular

> **singular**: `string`

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`name`](list-detail.md#name)

##### onNavigate?

> `optional` **onNavigate?**: (`href`) => `void`

Called with the href when someone clicks a row's link; pass it to your router. Without it the
browser follows the link. New-tab clicks are always the browser's.

###### Parameters

###### href

`string`

###### Returns

`void`

##### onQuery?

> `optional` **onQuery?**: (`query`) => `void`

Hands the search, filters, sort and page to your app. Called with the whole query when someone changes
part of it; nothing changes on screen until you set the element's `query`. Without it, the table keeps
them itself, and forgets them when it leaves the page.

###### Parameters

###### query

[`FullTableQuery`](#fulltablequery)

###### Returns

`void`

##### pageSize?

> `optional` **pageSize?**: `number`

Rows per page. Default: no paging.

##### rowHeader?

> `optional` **rowHeader?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Column whose cell names the row (a <th scope="row">). Default: the first column.

##### rowHref?

> `optional` **rowHref?**: (`id`, `item`) => `string`

Turns the row header into a link, e.g. to the item's list-detail page.

###### Parameters

###### id

`string`

###### item

`Item`

###### Returns

`string`

##### search?

> `optional` **search?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Fields the search box looks in. Omit for no search box.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`search`](list-detail.md#search)

##### sort?

> `optional` **sort?**: [`Sort`](list-detail.md#sort-1)\<`NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>\>

Initial sort.

##### sortable?

> `optional` **sortable?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Columns the user can sort by clicking their header. Default: all of them.

***

### TableController

#### Type Parameters

##### Item

`Item`

#### Properties

##### resolved

> `readonly` **resolved**: [`ResolvedTable`](#resolvedtable)\<`Item`\>

#### Methods

##### asked()

> **asked**(): [`FullQuery`](list-detail.md#fullquery)

The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet.

###### Returns

[`FullQuery`](list-detail.md#fullquery)

##### getState()

> **getState**(): [`TableState`](#tablestate)\<`Item`\>

###### Returns

[`TableState`](#tablestate)\<`Item`\>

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

##### options()

> **options**(`key`): `string`[]

###### Parameters

###### key

`string`

###### Returns

`string`[]

##### pageCount()

> **pageCount**(): `number`

###### Returns

`number`

##### pageRows()

> **pageRows**(): `Item`[]

The rows on the current page.

###### Returns

`Item`[]

##### rows()

> **rows**(): `Item`[]

All rows after search, filters and sort.

###### Returns

`Item`[]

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

Show the app's items, keeping search, filters, sort and page. Undefined means loading.

###### Parameters

###### items

readonly `Item`[] \| `undefined`

###### Returns

`void`

##### setPage()

> **setPage**(`page`): `void`

###### Parameters

###### page

`number`

###### Returns

`void`

##### setQuery()

> **setQuery**(`query`): `void`

The app says what to show: see `onQuery`. Undefined is the starting view.

###### Parameters

###### query

[`TableQuery`](#tablequery) \| `undefined`

###### Returns

`void`

##### setText()

> **setText**(`text`): `void`

###### Parameters

###### text

`string`

###### Returns

`void`

##### subscribe()

> **subscribe**(`listener`): () => `void`

###### Parameters

###### listener

(`state`) => `void`

###### Returns

() => `void`

##### toggleSort()

> **toggleSort**(`key`): `void`

Sort by a column: ascending first, then flips direction on each call.

###### Parameters

###### key

`string`

###### Returns

`void`

***

### TableLabels

#### Properties

##### allOption

> **allOption**: `string`

##### caption

> **caption**: `string`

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

##### empty

> **empty**: `string`

##### loadFailed

> **loadFailed**: `string`

##### loading

> **loading**: `string`

##### next

> **next**: `string`

##### page

> **page**: (`page`, `pages`) => `string`

###### Parameters

###### page

`number`

###### pages

`number`

###### Returns

`string`

##### pagination

> **pagination**: `string`

##### previous

> **previous**: `string`

##### search

> **search**: `string`

***

### TableQuery

What a table shows: the search, filters, sort and page.

#### Extends

- [`Query`](list-detail.md#query-2)

#### Properties

##### filters?

> `optional` **filters?**: `Record`\<`string`, `string`\>

field key → required value. Empty strings are ignored.

###### Inherited from

[`Query`](list-detail.md#query-2).[`filters`](list-detail.md#filters-2)

##### page?

> `optional` **page?**: `number`

1-based.

##### sort?

> `optional` **sort?**: [`Sort`](list-detail.md#sort-1)\<`string`\>

###### Inherited from

[`Query`](list-detail.md#query-2).[`sort`](list-detail.md#sort)

##### text?

> `optional` **text?**: `string`

###### Inherited from

[`Query`](list-detail.md#query-2).[`text`](list-detail.md#text)

***

### TableRenderer

#### Methods

##### mount()

> **mount**\<`Item`\>(`host`, `controller`): () => `void`

###### Type Parameters

###### Item

`Item`

###### Parameters

###### host

`HTMLElement`

###### controller

[`TableController`](#tablecontroller)\<`Item`\>

###### Returns

() => `void`

***

### TableState

#### Type Parameters

##### Item

`Item`

#### Properties

##### error?

> `optional` **error?**: `string`

A message from the app about loading, shown along with whatever items there are.

##### filters

> **filters**: `Record`\<`string`, `string`\>

##### items

> **items**: readonly `Item`[]

##### page

> **page**: `number`

1-based.

##### sort

> **sort**: [`Sort`](list-detail.md#sort-1)\<`string`\> \| `undefined`

##### status

> **status**: [`LoadStatus`](#loadstatus)

##### text

> **text**: `string`

## Type Aliases

### FullTableQuery

> **FullTableQuery** = [`FullQuery`](list-detail.md#fullquery) & `object`

#### Type Declaration

##### page

> **page**: `number`

##### sort?

> `optional` **sort?**: [`Sort`](list-detail.md#sort-1)

***

### LoadStatus

> **LoadStatus** = `"idle"` \| `"loading"` \| `"ready"` \| `"error"`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`TableRenderer`](#tablerenderer)

A real <table> with a <caption>, column headers and a row header per row. Sortable headers
are buttons and the sorted column carries aria-sort. The table sits in a focusable,
labelled scroll region so wide tables can be scrolled by keyboard. Unstyled except for
trope-table* class names.

## Functions

### createAgentTools()

> **createAgentTools**\<`Item`\>(`config`): [`AgentTools`](list-detail.md#agenttools)

Agent tools for a table config; list results carry the table's columns.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`TableConfig`](#tableconfig)\<`Item`, `string`\>

#### Returns

[`AgentTools`](list-detail.md#agenttools)

***

### createTableController()

> **createTableController**\<`Item`\>(`config`): [`TableController`](#tablecontroller)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`TableConfig`](#tableconfig)\<`Item`, `string`\>

#### Returns

[`TableController`](#tablecontroller)\<`Item`\>

***

### defineTable()

> **defineTable**\<`Item`, `Computed`\>(`config`): [`TableConfig`](#tableconfig)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Parameters

##### config

[`TableConfig`](#tableconfig)\<`Item`, `Computed`\>

#### Returns

[`TableConfig`](#tableconfig)\<`Item`, `Computed`\>

***

### defineTableElement()

> **defineTableElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-table"`

#### Returns

`void`

***

### resolveTable()

> **resolveTable**\<`Item`\>(`config`): [`ResolvedTable`](#resolvedtable)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`TableConfig`](#tableconfig)\<`Item`, `string`\>

#### Returns

[`ResolvedTable`](#resolvedtable)\<`Item`\>

## References

### AgentTools

Re-exports [AgentTools](list-detail.md#agenttools)

***

### CollectionConfig

Re-exports [CollectionConfig](list-detail.md#collectionconfig)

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

### FullQuery

Re-exports [FullQuery](list-detail.md#fullquery)

***

### JsonSchema

Re-exports [JsonSchema](list-detail.md#jsonschema)

***

### Option

Re-exports [Option](list-detail.md#option)

***

### Query

Re-exports [Query](list-detail.md#query-2)

***

### Sort

Re-exports [Sort](list-detail.md#sort-1)

***

### ToolDefinition

Re-exports [ToolDefinition](list-detail.md#tooldefinition)
