[**tropes**](index.md)

***

[tropes](index.md) / shell

# shell

## Classes

### TropeShellElement

<trope-shell>: wraps the page content you put inside it in <main> and draws the header,
optional sidebar and footer around it from `config`. Direct children with slot="actions" go in the
header instead. Light DOM. Set `current` whenever your app navigates; it never watches the URL itself.

Frameworks add and remove an element's children by calling appendChild, insertBefore, removeChild and
replaceChild on it. The shell has moved its children, so it carries those calls out where they went.

A server puts the children in <main> itself (see tropes/server). Until `config` is set, that markup
stays, and the shell tells a framework looking for its children, through `firstChild`, where they are.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeShellElement**(): [`TropeShellElement`](#tropeshellelement)

###### Returns

[`TropeShellElement`](#tropeshellelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`ShellConfig`](#shellconfig) \| `undefined`

###### Returns

[`ShellConfig`](#shellconfig) \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`ShellConfig`](#shellconfig) \| `undefined`

###### Returns

`void`

##### current

###### Get Signature

> **get** **current**(): `string` \| `undefined`

The current page's URL, which links are marked against. Until you set it, the address when the
shell was drawn. Set it whenever your app navigates without loading a new page.

###### Returns

`string` \| `undefined`

###### Set Signature

> **set** **current**(`current`): `void`

###### Parameters

###### current

`string` \| `undefined`

###### Returns

`void`

##### firstChild

###### Get Signature

> **get** **firstChild**(): `ChildNode` \| `null`

The first of the page's own children, while a server's markup is still around them.

###### Returns

`ChildNode` \| `null`

###### Overrides

`BaseElement.firstChild`

##### renderer

###### Get Signature

> **get** **renderer**(): [`ShellRenderer`](#shellrenderer)

###### Returns

[`ShellRenderer`](#shellrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`ShellRenderer`](#shellrenderer)

###### Returns

`void`

#### Methods

##### appendChild()

> **appendChild**\<`T`\>(`node`): `T`

The **`appendChild()`** method of the Node interface adds a node to the end of the list of children of a specified parent node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/appendChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`T`

###### Returns

`T`

###### Overrides

`BaseElement.appendChild`

##### connectedCallback()

> **connectedCallback**(): `void`

###### Returns

`void`

##### disconnectedCallback()

> **disconnectedCallback**(): `void`

###### Returns

`void`

##### insertBefore()

> **insertBefore**\<`T`\>(`node`, `before`): `T`

The **`insertBefore()`** method of the Node interface inserts a node before a reference node as a child of a specified parent node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/insertBefore)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`T`

###### before

`Node` \| `null`

###### Returns

`T`

###### Overrides

`BaseElement.insertBefore`

##### removeChild()

> **removeChild**\<`T`\>(`node`): `T`

The **`removeChild()`** method of the Node interface removes a child node from the DOM and returns the removed node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/removeChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`T`

###### Returns

`T`

###### Overrides

`BaseElement.removeChild`

##### replaceChild()

> **replaceChild**\<`T`\>(`node`, `old`): `T`

The **`replaceChild()`** method of the Node interface replaces a child node within the given (parent) node.

[MDN Reference](https://developer.mozilla.org/docs/Web/API/Node/replaceChild)

###### Type Parameters

###### T

`T` *extends* `Node`

###### Parameters

###### node

`Node`

###### old

`T`

###### Returns

`T`

###### Overrides

`BaseElement.replaceChild`

## Interfaces

### MountedShell

#### Properties

##### actions

> **actions**: `HTMLElement`

##### main

> **main**: `HTMLElement`

#### Methods

##### setCurrent()

> **setCurrent**(`current`): `void`

###### Parameters

###### current

`string`

###### Returns

`void`

##### unmount()

> **unmount**(): `void`

###### Returns

`void`

***

### NavGroup

#### Properties

##### label

> **label**: `string`

##### links

> **links**: [`NavLink`](#navlink)[]

***

### NavLink

#### Extends

- `Partial`\<`Pick`\<`HTMLAnchorElement`, `"target"` \| `"rel"` \| `"download"` \| `"hreflang"`\>\>

#### Properties

##### active?

> `optional` **active?**: (`current`) => `boolean`

Whether this link's section is current, given the current page (the element's `current`): e.g.
"Batches" while a batch is open. It's then marked `aria-current="true"`. A link to the current page
itself is always marked `aria-current="page"`.

###### Parameters

###### current

`string`

###### Returns

`boolean`

##### description?

> `optional` **description?**: `string`

Explains the page to agents (used in llms.txt).

##### href

> **href**: `string`

##### label

> **label**: `string`

***

### ShellConfig

#### Properties

##### brand

> **brand**: `object`

Site name and home link, top left.

###### href

> **href**: `string`

###### label

> **label**: `string`

###### logo?

> `optional` **logo?**: `string`

##### description?

> `optional` **description?**: `string`

One or two sentences about the site, for agents (llms.txt) and the footer.

##### footer?

> `optional` **footer?**: `object`

Footer link groups. Default: one group holding the primary nav.

###### groups?

> `optional` **groups?**: [`NavGroup`](#navgroup)[]

###### note?

> `optional` **note?**: `string`

##### isCurrent?

> `optional` **isCurrent?**: (`href`, `current`) => `boolean`

Decide whether a link is the current page (the element's `current`). Default: the same path,
ignoring query, hash, a trailing slash and index.html.

###### Parameters

###### href

`string`

###### current

`string`

###### Returns

`boolean`

##### labels?

> `optional` **labels?**: `Partial`\<[`ShellLabels`](#shelllabels)\>

##### nav

> **nav**: [`NavLink`](#navlink)[]

Primary navigation in the header.

##### onNavigate?

> `optional` **onNavigate?**: (`href`) => `void`

Called with the href when someone clicks a link within your site; pass it to your router, then
set the element's `current`. Without it the browser follows the link. New-tab clicks and
links to other sites are always the browser's.

###### Parameters

###### href

`string`

###### Returns

`void`

##### sidebar?

> `optional` **sidebar?**: [`NavGroup`](#navgroup)[]

Grouped section navigation in a sidebar. Omit for no sidebar.

***

### ShellLabels

#### Properties

##### footerNav

> **footerNav**: `string`

##### menu

> **menu**: `string`

##### primaryNav

> **primaryNav**: `string`

##### sectionNav

> **sectionNav**: `string`

##### skip

> **skip**: `string`

***

### ShellRenderer

#### Methods

##### mount()

> **mount**(`host`, `config`, `content`, `current`, `actions`): [`MountedShell`](#mountedshell)

Draw the page chrome around `content` (the nodes the page put inside the element), which
ends up in <main>, marking the links to `current`. `actions` are the page's own elements for the
header (slot="actions"), to place as they are. Returns the elements that hold them, `main` and
`actions`, where the shell puts children that come later (it hides `actions` while empty);
setCurrent, which re-marks the links; and unmount, which removes the chrome and hands the content
and actions back to the host.

###### Parameters

###### host

`HTMLElement`

###### config

[`ShellConfig`](#shellconfig)

###### content

`Node`[]

###### current

`string`

###### actions

`Node`[]

###### Returns

[`MountedShell`](#mountedshell)

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`ShellRenderer`](#shellrenderer)

Skip link, <header> with brand, primary <nav> (plus a menu button for small screens) and the page's actions,
optional <aside> with grouped section nav, <main>, and a <footer> with link groups. The
current page gets aria-current="page", and a link whose section is current gets "true". Layout and the small-screen breakpoint are left to
CSS: the header carries data-menu="open" while the menu is expanded.

## Functions

### defineShell()

> **defineShell**(`config`): [`ShellConfig`](#shellconfig)

#### Parameters

##### config

[`ShellConfig`](#shellconfig)

#### Returns

[`ShellConfig`](#shellconfig)

***

### defineShellElement()

> **defineShellElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-shell"`

#### Returns

`void`

***

### llmsTxt()

> **llmsTxt**(`config`, `baseUrl`): `string`

The site's navigation as an llms.txt file (https://llmstxt.org): an H1 with the site name, the
description as a blockquote, then one H2 section of links per nav group. Serve it at
/llms.txt. Relative hrefs are made absolute against `baseUrl`; a link already listed in an
earlier section is not repeated.

#### Parameters

##### config

[`ShellConfig`](#shellconfig)

##### baseUrl

`string`

#### Returns

`string`

***

### samePath()

> **samePath**(`href`, `here?`): `boolean`

Same path (ignoring a trailing slash and index.html) as the page we're on.

#### Parameters

##### href

`string`

##### here?

`string` = `location.href`

#### Returns

`boolean`
