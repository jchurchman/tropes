[**tropes**](index.md)

***

[tropes](index.md) / list-detail

# list-detail

## Classes

### TropeListDetailElement

<trope-list-detail>: give it a config (and optionally a renderer) as properties.
Renders into light DOM, keeps the open item in the URL (see config.routing), and fires
"trope-list-detail:select" (bubbling, composed) whenever the open item changes.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeListDetailElement**(): [`TropeListDetailElement`](#tropelistdetailelement)

###### Returns

[`TropeListDetailElement`](#tropelistdetailelement)

###### Inherited from

`HTMLElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`ListDetailConfig`](#listdetailconfig)\<`any`\> \| `undefined`

###### Returns

[`ListDetailConfig`](#listdetailconfig)\<`any`\> \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`ListDetailConfig`](#listdetailconfig)\<`any`\> \| `undefined`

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

#### Properties

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`\>[]

##### filtering?

> `optional` **filtering?**: `"source"` \| `"local"`

Who searches, filters and sorts. "local" (default): tropes does, in the browser, on whatever
`items` returns. "source": your `items` function already did, so tropes shows its results as
they are and asks again whenever the query changes.

##### filters?

> `optional` **filters?**: `string`[]

Fields offered as dropdown filters.

##### id

> **id**: `string`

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

> `optional` **search?**: `string`[]

Fields the search box looks in. Omit for no search box.

***

### EditConfig

#### Type Parameters

##### Item

`Item`

#### Properties

##### fields?

> `optional` **fields?**: ([`FieldSpec`](form.md#fieldspec) \| [`FieldGroup`](form.md#fieldgroup))[]

The edit form's fields (the form trope's field specs; names match item fields). Default: the
title, the body, then each detail field (never the id), by type: text, textarea for longtext, number, date, url for
url and image, checkbox for boolean, and comma-separated text for tags.

##### onSave

> **onSave**: (`item`, `values`) => `void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \} \| `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult) \| \{ `item`: `Item`; \}\>

Save the changes: tropes doesn't. Return errors to show them in the form; return
`{ item }` with the updated item to show it at once; return nothing and tropes asks
`items` again.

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

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents (goes into tool and JSON schemas).

##### key

> **key**: `string`

Property name on the item, or any unique name when `value` computes it.

##### label?

> `optional` **label?**: `string`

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

- [`CollectionConfig`](#collectionconfig)\<`Item`\>

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

#### Properties

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`description`](#description)

##### detail?

> `optional` **detail?**: `object`

###### body?

> `optional` **body?**: `string`

A field shown as the detail's main content, right under the heading and without a label,
e.g. an article's body. It's left out of the default `fields`.

###### fields?

> `optional` **fields?**: `string`[]

Fields shown in the detail view, in order. Default: every field except the title and body.

##### edit?

> `optional` **edit?**: [`EditConfig`](#editconfig)\<`Item`\>

Adds an Edit button to the detail view that swaps the fields for a form.

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`\>[]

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

> `optional` **filters?**: `string`[]

Fields offered as dropdown filters.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`filters`](#filters)

##### id

> **id**: `string`

Key of the field holding each item's unique, URL-safe id.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`id`](#id)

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

> `optional` **image?**: `string`

###### meta?

> `optional` **meta?**: `string`[]

Small extra fields under the title, e.g. year and tags.

###### sort?

> `optional` **sort?**: [`Sort`](#sort-1)

###### subtitle?

> `optional` **subtitle?**: `string`

###### title

> **title**: `string`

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

##### param?

> `optional` **param?**: `string`

URL parameter name. Default: the singular name.

##### routing?

> `optional` **routing?**: `"none"` \| `"hash"` \| `"query"`

Keep the open item in the URL so it can be linked, bookmarked and fetched by agents.
"query" (default) uses ?<param>=<id>, "hash" uses #<param>=<id>, "none" keeps it in memory.

##### search?

> `optional` **search?**: `string`[]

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

##### select()

> **select**(`id`): `void`

###### Parameters

###### id

`string` \| `null`

###### Returns

`void`

##### selected()

> **selected**(): `Item` \| `undefined`

The open item, or undefined if none is open or the id matches nothing.

###### Returns

`Item` \| `undefined`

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

##### setText()

> **setText**(`text`): `void`

###### Parameters

###### text

`string`

###### Returns

`void`

##### stopEditing()

> **stopEditing**(): `void`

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

##### search

> **search**: `string`

***

### ListDetailRenderer

An adapter that draws a list-detail controller into a host element. Returns a function that
removes what it drew. Semantic HTML is the first; component-library renderers implement the
same shape.

#### Methods

##### mount()

> **mount**\<`Item`\>(`host`, `controller`, `nav`): () => `void`

###### Type Parameters

###### Item

`Item`

###### Parameters

###### host

`HTMLElement`

###### controller

[`ListDetailController`](#listdetailcontroller)\<`Item`\>

###### nav

[`Navigation`](#navigation)

###### Returns

() => `void`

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

##### query

> **query**: `object`

###### filters

> **filters**: `Record`\<`string`, `string`\>

###### text

> **text**: `string`

##### selectedId

> **selectedId**: `string` \| `null`

##### status

> **status**: [`LoadStatus`](#loadstatus)

***

### Navigation

#### Extended by

- [`Router`](#router)

#### Methods

##### hrefFor()

> **hrefFor**(`id`): `string`

The URL that opens an item (or the list, for null). Lets renderers emit real links.

###### Parameters

###### id

`string` \| `null`

###### Returns

`string`

***

### Query

#### Properties

##### filters?

> `optional` **filters?**: `Record`\<`string`, `string`\>

field key → required value. Empty strings are ignored.

##### sort?

> `optional` **sort?**: [`Sort`](#sort-1)

##### text?

> `optional` **text?**: `string`

***

### ResolvedCollection

#### Extended by

- [`ResolvedConfig`](#resolvedconfig)
- [`ResolvedTable`](table.md#resolvedtable)
- [`ResolvedBoard`](board.md#resolvedboard)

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

> **config**: [`ListDetailConfig`](#listdetailconfig)\<`Item`\>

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

### Router

#### Extends

- [`Navigation`](#navigation)

#### Methods

##### hrefFor()

> **hrefFor**(`id`): `string`

The URL that opens an item (or the list, for null). Lets renderers emit real links.

###### Parameters

###### id

`string` \| `null`

###### Returns

`string`

###### Inherited from

[`Navigation`](#navigation).[`hrefFor`](#hreffor)

##### listen()

> **listen**(`onChange`): () => `void`

Call back when the user goes back/forward. Returns a function that stops listening.

###### Parameters

###### onChange

(`id`) => `void`

###### Returns

() => `void`

##### read()

> **read**(): `string` \| `null`

The id in the current URL, or null.

###### Returns

`string` \| `null`

##### write()

> **write**(`id`): `void`

Put an id in the URL, adding a history entry.

###### Parameters

###### id

`string` \| `null`

###### Returns

`void`

***

### SelectEventDetail

#### Properties

##### id

> **id**: `string` \| `null`

***

### Sort

#### Properties

##### direction?

> `optional` **direction?**: `"desc"` \| `"asc"`

##### key

> **key**: `string`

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

### FieldType

> **FieldType** = `"text"` \| `"longtext"` \| `"number"` \| `"date"` \| `"url"` \| `"image"` \| `"tags"` \| `"boolean"`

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
Focus moves to the detail heading on open and back to the row on close. Unstyled except for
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

[`ListDetailConfig`](#listdetailconfig)\<`Item`\>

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

[`ListDetailConfig`](#listdetailconfig)\<`Item`\>

#### Returns

[`ListDetailController`](#listdetailcontroller)\<`Item`\>

***

### createRouter()

> **createRouter**(`config`): [`Router`](#router)

#### Parameters

##### config

[`ListDetailConfig`](#listdetailconfig)\<`unknown`\>

#### Returns

[`Router`](#router)

***

### defineListDetail()

> **defineListDetail**\<`Item`\>(`config`): [`ListDetailConfig`](#listdetailconfig)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`ListDetailConfig`](#listdetailconfig)\<`Item`\>

#### Returns

[`ListDetailConfig`](#listdetailconfig)\<`Item`\>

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

[`CollectionConfig`](#collectionconfig)\<`Item`\>

##### resolved

[`ResolvedCollection`](#resolvedcollection)\<`Item`\>

##### items

readonly `Item`[]

##### query

[`Query`](#query-1)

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

[`ListDetailConfig`](#listdetailconfig)\<`Item`\>

#### Returns

[`ResolvedConfig`](#resolvedconfig)\<`Item`\>
