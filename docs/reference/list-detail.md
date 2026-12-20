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

#### Type Parameters

##### Item

`Item` = `Record`\<`string`, `unknown`\>

#### Properties

##### description?

> `optional` **description?**: `string`

One or two sentences telling agents what this collection is.

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`\>[]

##### filters?

> `optional` **filters?**: `string`[]

Fields offered as dropdown filters.

##### id

> **id**: `string`

Key of the field holding each item's unique, URL-safe id.

##### items

> **items**: readonly `Item`[] \| (() => readonly `Item`[] \| `Promise`\<readonly `Item`[]\>)

The items, or a function that loads them. Tropes is UI only: you own the fetching.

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

##### fields

> **fields**: [`FieldDef`](#fielddef)\<`Item`\>[]

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`fields`](#fields)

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

##### items

> **items**: readonly `Item`[] \| (() => readonly `Item`[] \| `Promise`\<readonly `Item`[]\>)

The items, or a function that loads them. Tropes is UI only: you own the fetching.

###### Inherited from

[`CollectionConfig`](#collectionconfig).[`items`](#items)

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

###### Returns

`Promise`\<`void`\>

##### options()

> **options**(`key`): `string`[]

Distinct values of a field across all items, for filter dropdowns.

###### Parameters

###### key

`string`

###### Returns

`string`[]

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

##### setFilter()

> **setFilter**(`key`, `value`): `void`

###### Parameters

###### key

`string`

###### value

`string`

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

##### empty

> **empty**: `string`

##### loadFailed

> **loadFailed**: `string`

##### loading

> **loading**: `string`

##### notFound

> **notFound**: `string`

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

##### items

> **items**: readonly `Item`[]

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

[`ResolvedCollection`](#resolvedcollection).[`fields`](#fields-2)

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
