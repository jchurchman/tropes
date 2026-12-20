[**tropes**](index.md)

***

[tropes](index.md) / tabs

# tabs

## Classes

### TropeTabsElement

<trope-tabs>: give it a config as a property. Without `config.tabs`, its children marked
`data-tab="Label"` (or holding a heading) become the tabs. Light DOM. Fires
"trope-tabs:change" (bubbling, composed) when another tab opens.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeTabsElement**(): [`TropeTabsElement`](#tropetabselement)

###### Returns

[`TropeTabsElement`](#tropetabselement)

###### Inherited from

`HTMLElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`TabsConfig`](#tabsconfig) \| `undefined`

###### Returns

[`TabsConfig`](#tabsconfig) \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`TabsConfig`](#tabsconfig) \| `undefined`

###### Returns

`void`

##### selected

###### Get Signature

> **get** **selected**(): `string` \| `undefined`

The open tab's id.

###### Returns

`string` \| `undefined`

###### Set Signature

> **set** **selected**(`id`): `void`

###### Parameters

###### id

`string` \| `undefined`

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

### MountedTabs

#### Methods

##### select()

> **select**(`id`, `focus?`): `void`

###### Parameters

###### id

`string`

###### focus?

`boolean`

###### Returns

`void`

##### selected()

> **selected**(): `string`

###### Returns

`string`

##### unmount()

> **unmount**(): `void`

###### Returns

`void`

***

### TabChangeDetail

#### Properties

##### id

> **id**: `string`

***

### TabsConfig

#### Properties

##### activation?

> `optional` **activation?**: `"auto"` \| `"manual"`

"auto" (default): moving with the arrow keys opens the tab. "manual": arrows move focus and
Enter or Space opens it. Use "manual" when opening a tab is slow.

##### label

> **label**: `string`

Names the tablist for screen readers, e.g. "Project views".

##### orientation?

> `optional` **orientation?**: `"horizontal"` \| `"vertical"`

"horizontal" (default) uses ←/→; "vertical" uses ↑/↓.

##### selected?

> `optional` **selected?**: `string`

Id of the tab open at first. Default: the first.

##### tabs?

> `optional` **tabs?**: [`TabSpec`](#tabspec)[]

The tabs. Omit to build them from the element's own children: each child with a
`data-tab="Label"` attribute (or, failing that, a heading inside it) becomes a tab and its
panel, so the page reads as plain sections without JavaScript.

***

### TabSpec

#### Properties

##### content

> **content**: `string` \| `Node` \| (() => `string` \| `Node`)

The panel's content. Text, nodes, or a function called the first time the tab opens.

##### id

> **id**: `string`

Unique id, used in events and `selected`.

##### label

> **label**: `string`

## Functions

### defineTabs()

> **defineTabs**(`config`): [`TabsConfig`](#tabsconfig)

#### Parameters

##### config

[`TabsConfig`](#tabsconfig)

#### Returns

[`TabsConfig`](#tabsconfig)

***

### defineTabsElement()

> **defineTabsElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-tabs"`

#### Returns

`void`

***

### mountTabs()

> **mountTabs**(`host`, `config`, `onChange?`): [`MountedTabs`](#mountedtabs)

The ARIA tabs pattern (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/). One tab stop for the
whole tablist (roving tabindex); arrow keys move between tabs and wrap, Home/End jump to the
ends. Each tab controls a role="tabpanel" labelled by it; panels are focusable so keyboard users
can reach content without links in it. Unstyled except trope-tabs* classes.

#### Parameters

##### host

`HTMLElement`

##### config

[`TabsConfig`](#tabsconfig)

##### onChange?

(`id`) => `void`

#### Returns

[`MountedTabs`](#mountedtabs)
