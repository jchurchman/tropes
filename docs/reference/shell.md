[**tropes**](index.md)

***

[tropes](index.md) / shell

# shell

## Classes

### TropeShellElement

<trope-shell>: wraps the page content you put inside it in <main> and draws the header,
optional sidebar and footer around it from `config`. Light DOM. Re-marks the current page on
back/forward; call refresh() after client-side navigation that uses pushState.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeShellElement**(): [`TropeShellElement`](#tropeshellelement)

###### Returns

[`TropeShellElement`](#tropeshellelement)

###### Inherited from

`HTMLElement.constructor`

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

##### connectedCallback()

> **connectedCallback**(): `void`

###### Returns

`void`

##### disconnectedCallback()

> **disconnectedCallback**(): `void`

###### Returns

`void`

##### refresh()

> **refresh**(): `void`

###### Returns

`void`

## Interfaces

### NavGroup

#### Properties

##### label

> **label**: `string`

##### links

> **links**: [`NavLink`](#navlink)[]

***

### NavLink

#### Properties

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

> `optional` **isCurrent?**: (`href`) => `boolean`

Decide whether a link is the current page. Default: same path as the current URL.

###### Parameters

###### href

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
call the element's `refresh()`. Without it the browser follows the link. New-tab clicks and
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

> **mount**(`host`, `config`, `content`): `object`

Draw the page chrome around `content` (the nodes the page put inside the element), which
ends up in <main>. Returns { refresh, unmount }: refresh re-marks the current page,
unmount removes the chrome and hands `content` back to the host.

###### Parameters

###### host

`HTMLElement`

###### config

[`ShellConfig`](#shellconfig)

###### content

`Node`[]

###### Returns

`object`

###### refresh()

> **refresh**(): `void`

###### Returns

`void`

###### unmount()

> **unmount**(): `void`

###### Returns

`void`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`ShellRenderer`](#shellrenderer)

Skip link, <header> with brand and primary <nav> (plus a menu button for small screens),
optional <aside> with grouped section nav, <main>, and a <footer> with link groups. The
current page gets aria-current="page". Layout and the small-screen breakpoint are left to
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
