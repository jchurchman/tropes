[**tropes**](index.md)

***

[tropes](index.md) / board

# board

## Classes

### TropeBoardElement

<trope-board>: give it a config (and optionally a renderer) as properties. Light DOM.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeBoardElement**(): [`TropeBoardElement`](#tropeboardelement)

###### Returns

[`TropeBoardElement`](#tropeboardelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`BoardConfig`](#boardconfig)\<`any`, `string`\> \| `undefined`

###### Returns

[`BoardConfig`](#boardconfig)\<`any`, `string`\> \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`BoardConfig`](#boardconfig)\<`any`, `string`\> \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`BoardController`](#boardcontroller)\<`any`\> \| `undefined`

###### Returns

[`BoardController`](#boardcontroller)\<`any`\> \| `undefined`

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

> **get** **query**(): [`Query`](list-detail.md#query-2) \| `undefined`

The search and filters to show. With `onQuery` in the config your app holds them: set this each time
onQuery reports a change. Without it, this is only where the element starts. Setting an equal query does
nothing, and keys the config doesn't have are ignored, so it can come straight from a URL.

###### Returns

[`Query`](list-detail.md#query-2) \| `undefined`

###### Set Signature

> **set** **query**(`query`): `void`

###### Parameters

###### query

[`Query`](list-detail.md#query-2) \| `undefined`

###### Returns

`void`

##### renderer

###### Get Signature

> **get** **renderer**(): [`BoardRenderer`](#boardrenderer)

###### Returns

[`BoardRenderer`](#boardrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`BoardRenderer`](#boardrenderer)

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

### BoardColumn

#### Properties

##### id

> **id**: `string`

##### label

> **label**: `string`

##### limit?

> `optional` **limit?**: `number`

A work-in-progress limit, shown on the column ("3 of 5"). Moves past it still work.

***

### BoardConfig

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

##### board

> **board**: `object`

###### column

> **column**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Field holding the id of the column each card is in.

###### meta?

> `optional` **meta?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Small extra fields on each card.

###### title

> **title**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>

Field shown as each card's title.

##### cardHref?

> `optional` **cardHref?**: (`id`, `item`) => `string`

Makes each card's title a link, e.g. to its list-detail page.

###### Parameters

###### id

`string`

###### item

`Item`

###### Returns

`string`

##### columns?

> `optional` **columns?**: [`BoardColumn`](#boardcolumn)[]

The columns, in order. Default: one for each of the column field's `options`.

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

> `optional` **labels?**: `Partial`\<[`BoardLabels`](#boardlabels)\>

##### name

> **name**: `object`

What the items are called, e.g. { singular: "project" }. Plural defaults to singular + "s".

###### plural?

> `optional` **plural?**: `string`

###### singular

> **singular**: `string`

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`name`](list-detail.md#name)

##### onMove

> **onMove**: (`item`, `to`) => `void` \| \{ `error?`: `string`; \} \| `Promise`\<`void` \| \{ `error?`: `string`; \}\>

Save a move: tropes doesn't. The card moves on screen at once; return `{ error }` (or throw) to
put it back and announce the problem.

###### Parameters

###### item

`Item`

###### to

[`MoveTarget`](#movetarget)

###### Returns

`void` \| \{ `error?`: `string`; \} \| `Promise`\<`void` \| \{ `error?`: `string`; \}\>

##### onNavigate?

> `optional` **onNavigate?**: (`href`) => `void`

Called with the href when someone clicks a card's link; pass it to your router. Without it the
browser follows the link. New-tab clicks are always the browser's.

###### Parameters

###### href

`string`

###### Returns

`void`

##### onQuery?

> `optional` **onQuery?**: (`query`) => `void`

Hands the search and filters to your app. Called with the whole query when someone changes part of it;
nothing changes on screen until you set the element's `query`. Without it, the board keeps them itself,
and forgets them when it leaves the page.

###### Parameters

###### query

[`FullQuery`](list-detail.md#fullquery)

###### Returns

`void`

##### search?

> `optional` **search?**: `NoInfer`\<[`FieldKey`](list-detail.md#fieldkey)\<`Item`, `Computed`\>\>[]

Fields the search box looks in. Omit for no search box.

###### Inherited from

[`CollectionConfig`](list-detail.md#collectionconfig).[`search`](list-detail.md#search)

##### title

> **title**: `string`

Names the board, e.g. "Project board".

***

### BoardController

#### Type Parameters

##### Item

`Item`

#### Properties

##### resolved

> `readonly` **resolved**: [`ResolvedBoard`](#resolvedboard)\<`Item`\>

#### Methods

##### asked()

> **asked**(): [`FullQuery`](list-detail.md#fullquery)

The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet.

###### Returns

[`FullQuery`](list-detail.md#fullquery)

##### columnOf()

> **columnOf**(`id`): `string` \| `undefined`

###### Parameters

###### id

`string`

###### Returns

`string` \| `undefined`

##### filtering()

> **filtering**(): `boolean`

Whether a search or filter is in force.

###### Returns

`boolean`

##### getState()

> **getState**(): [`BoardState`](#boardstate)

###### Returns

[`BoardState`](#boardstate)

##### item()

> **item**(`id`): `Item` \| `undefined`

###### Parameters

###### id

`string`

###### Returns

`Item` \| `undefined`

##### load()

> **load**(): `Promise`\<`void`\>

Ask the config's `items`. The element does this when the app hasn't set its `items` property.

###### Returns

`Promise`\<`void`\>

##### move()

> **move**(`id`, `column`, `index`): `Promise`\<`boolean`\>

Move a card to a position in the whole column, hidden cards included. Shown at once; undone if
onMove fails. Resolves true if it stuck.

###### Parameters

###### id

`string`

###### column

`string`

###### index

`number`

###### Returns

`Promise`\<`boolean`\>

##### options()

> **options**(`key`): `string`[]

The values to offer for a filter.

###### Parameters

###### key

`string`

###### Returns

`string`[]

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

Show the app's items. Undefined means loading. A card whose move is still being saved stays
where it was put; everything else follows the items.

###### Parameters

###### items

readonly `Item`[] \| `undefined`

###### Returns

`void`

##### setQuery()

> **setQuery**(`query`): `void`

The app says what to show: see `onQuery`. Undefined is every card.

###### Parameters

###### query

[`Query`](list-detail.md#query-2) \| `undefined`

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

##### titleOf()

> **titleOf**(`id`): `string`

###### Parameters

###### id

`string`

###### Returns

`string`

##### visible()

> **visible**(`column`): `string`[]

The ids of a column's cards that match the search and filters, in order.

###### Parameters

###### column

`string`

###### Returns

`string`[]

***

### BoardLabels

#### Properties

##### allOption

> **allOption**: `string`

##### count

> **count**: (`n`, `limit?`) => `string`

###### Parameters

###### n

`number`

###### limit?

`number`

###### Returns

`string`

##### countShown

> **countShown**: (`shown`, `total`, `limit?`) => `string`

A column's count while a search or filter hides some of its cards.

###### Parameters

###### shown

`number`

###### total

`number`

###### limit?

`number`

###### Returns

`string`

##### empty

> **empty**: `string`

##### loadFailed

> **loadFailed**: `string`

##### loading

> **loading**: `string`

##### move

> **move**: `string`

##### moveBottom

> **moveBottom**: `string`

##### moved

> **moved**: (`title`, `column`, `position`, `total`) => `string`

###### Parameters

###### title

`string`

###### column

`string`

###### position

`number`

###### total

`number`

###### Returns

`string`

##### moveDown

> **moveDown**: `string`

##### moveFailed

> **moveFailed**: (`title`) => `string`

###### Parameters

###### title

`string`

###### Returns

`string`

##### moveTo

> **moveTo**: (`column`) => `string`

###### Parameters

###### column

`string`

###### Returns

`string`

##### moveTop

> **moveTop**: `string`

##### moveUp

> **moveUp**: `string`

##### noMatches

> **noMatches**: `string`

In a column whose cards are all hidden by the search or filters.

##### results

> **results**: (`n`) => `string`

How many cards on the whole board match the search and filters.

###### Parameters

###### n

`number`

###### Returns

`string`

##### search

> **search**: `string`

***

### BoardRenderer

#### Methods

##### mount()

> **mount**\<`Item`\>(`host`, `board`): () => `void`

###### Type Parameters

###### Item

`Item`

###### Parameters

###### host

`HTMLElement`

###### board

[`BoardController`](#boardcontroller)\<`Item`\>

###### Returns

() => `void`

***

### BoardState

#### Properties

##### announcement?

> `optional` **announcement?**: `object`

The last thing to announce, with a counter so repeats are announced again.

###### n

> **n**: `number`

###### text

> **text**: `string`

##### columns

> **columns**: `Record`\<`string`, `string`[]\>

Card ids per column id, in order: every card, including any the search or filters hide.

##### error?

> `optional` **error?**: `string`

A message from the app about loading, shown along with whatever cards there are.

##### filters

> **filters**: `Record`\<`string`, `string`\>

##### moved?

> `optional` **moved?**: `string`

The card that just moved, so a renderer can put focus back on it.

##### status

> **status**: [`LoadStatus`](#loadstatus)

##### text

> **text**: `string`

***

### MoveTarget

#### Properties

##### after?

> `optional` **after?**: `string`

##### before?

> `optional` **before?**: `string`

Ids of the cards now around it, for saving an order (e.g. a fractional rank between them).

##### column

> **column**: `string`

##### index

> **index**: `number`

Position in the column after the move, from 0.

***

### ResolvedBoard

#### Extends

- [`ResolvedCollection`](list-detail.md#resolvedcollection)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Properties

##### columns

> **columns**: [`BoardColumn`](#boardcolumn)[]

##### config

> **config**: [`BoardConfig`](#boardconfig)\<`Item`, `string`\>

##### fields

> **fields**: `Map`\<`string`, [`ResolvedField`](list-detail.md#resolvedfield)\<`Item`\>\>

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`fields`](list-detail.md#fields-3)

##### labels

> **labels**: [`BoardLabels`](#boardlabels)

##### plural

> **plural**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`plural`](list-detail.md#plural)

##### singular

> **singular**: `string`

###### Inherited from

[`ResolvedCollection`](list-detail.md#resolvedcollection).[`singular`](list-detail.md#singular)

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

## Type Aliases

### LoadStatus

> **LoadStatus** = `"idle"` \| `"loading"` \| `"ready"` \| `"error"`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`BoardRenderer`](#boardrenderer)

Columns as labelled <section>s with a heading (label and count) and a list of cards. Each card
has a heading title and a Move menu button (move to another column, up, down, to the top or
bottom), so every move works by keyboard, screen reader and touch; native drag and drop is
there for mice. Moves are announced in a live region and focus follows the card. Unstyled
except trope-board* classes.

## Functions

### createAgentTools()

> **createAgentTools**\<`Item`\>(`config`): [`AgentTools`](list-detail.md#agenttools)

Agent tools for a board: list_<plural> and get_<singular> (summaries carry the title, column and
meta fields), plus move_<singular>({ id, column, position? }), which goes through the same
onMove. position counts from 1 and defaults to the end of the column.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`BoardConfig`](#boardconfig)\<`Item`, `string`\>

#### Returns

[`AgentTools`](list-detail.md#agenttools)

***

### createBoardController()

> **createBoardController**\<`Item`\>(`config`): [`BoardController`](#boardcontroller)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`BoardConfig`](#boardconfig)\<`Item`, `string`\>

#### Returns

[`BoardController`](#boardcontroller)\<`Item`\>

***

### defineBoard()

> **defineBoard**\<`Item`, `Computed`\>(`config`): [`BoardConfig`](#boardconfig)\<`Item`, `Computed`\>

#### Type Parameters

##### Item

`Item`

##### Computed

`Computed` *extends* `string` = `AnyComputed`\<`Item`\>

#### Parameters

##### config

[`BoardConfig`](#boardconfig)\<`Item`, `Computed`\>

#### Returns

[`BoardConfig`](#boardconfig)\<`Item`, `Computed`\>

***

### defineBoardElement()

> **defineBoardElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-board"`

#### Returns

`void`

***

### groupCards()

> **groupCards**\<`Item`\>(`resolved`, `items`): `Record`\<`string`, `string`[]\>

Card ids grouped by column, keeping the items' order. Cards in unknown columns go to the first.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### resolved

[`ResolvedBoard`](#resolvedboard)\<`Item`\>

##### items

readonly `Item`[]

#### Returns

`Record`\<`string`, `string`[]\>

***

### resolveBoard()

> **resolveBoard**\<`Item`\>(`config`): [`ResolvedBoard`](#resolvedboard)\<`Item`\>

#### Type Parameters

##### Item

`Item`

#### Parameters

##### config

[`BoardConfig`](#boardconfig)\<`Item`, `string`\>

#### Returns

[`ResolvedBoard`](#resolvedboard)\<`Item`\>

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

### Option

Re-exports [Option](list-detail.md#option)

***

### Query

Re-exports [Query](list-detail.md#query-2)

***

### ToolDefinition

Re-exports [ToolDefinition](list-detail.md#tooldefinition)
