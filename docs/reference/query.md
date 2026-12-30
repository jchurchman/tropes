[**tropes**](index.md)

***

[tropes](index.md) / query

# query

## Functions

### filterValues()

> **filterValues**\<`Item`\>(`collection`, `key`, `items`): `string`[]

Every distinct value of a field across items, sorted: the choices for a filter.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### collection

[`CollectionConfig`](list-detail.md#collectionconfig)\<`Item`, `string`\>

##### key

`string`

##### items

readonly `Item`[]

#### Returns

`string`[]

***

### searchItems()

> **searchItems**\<`Item`\>(`collection`, `items`, `query`): `Item`[]

Search, filter and sort items exactly as list-detail and table do in the browser: text matches
anywhere in the collection's `search` fields (case-insensitive), filters match exact values (any
tag, for tag fields), and sort compares numbers, dates and text naturally. No DOM: use it in a
"source" items function, on a server, or in tests.

#### Type Parameters

##### Item

`Item`

#### Parameters

##### collection

[`CollectionConfig`](list-detail.md#collectionconfig)\<`Item`, `string`\>

##### items

readonly `Item`[]

##### query

[`Query`](list-detail.md#query-1)

#### Returns

`Item`[]

## References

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

### Option

Re-exports [Option](list-detail.md#option)

***

### Query

Re-exports [Query](list-detail.md#query-1)

***

### Sort

Re-exports [Sort](list-detail.md#sort-1)
