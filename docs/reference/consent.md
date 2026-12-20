[**tropes**](index.md)

***

[tropes](index.md) / consent

# consent

## Interfaces

### Consent

#### Properties

##### categories

> **categories**: `Record`\<`string`, `boolean`\>

##### given

> **given**: `string`

ISO time the choice was made.

##### source

> **source**: `"choose"` \| `"accept-all"` \| `"reject-all"` \| `"gpc"`

How it was made: the banner's buttons, the settings dialog, or a Global Privacy Control signal.

##### version

> **version**: `string`

The config's version this was given for; a new version asks again.

***

### ConsentCategory

#### Properties

##### description

> **description**: `string`

What these cookies do, in plain words. Shown under the checkbox.

##### id

> **id**: `string`

e.g. "analytics". "essential" is conventional for the always-on one.

##### label

> **label**: `string`

##### required?

> `optional` **required?**: `boolean`

Always on and can't be turned off (essential cookies).

***

### ConsentConfig

#### Properties

##### categories

> **categories**: [`ConsentCategory`](#consentcategory)[]

Every kind of cookie the site sets. Optional ones start off until someone says yes.

##### container?

> `optional` **container?**: `HTMLElement`

Where the banner goes; it's inserted first, so it's early in the reading and tab order. Default document.body.

##### honorGlobalPrivacyControl?

> `optional` **honorGlobalPrivacyControl?**: `boolean`

Treat a browser's Global Privacy Control signal (navigator.globalPrivacyControl) as rejecting
every optional category, without showing the banner. Default true.

##### labels?

> `optional` **labels?**: `Partial`\<[`ConsentLabels`](#consentlabels)\>

##### onChange?

> `optional` **onChange?**: (`consent`) => `void`

Called with the choice whenever it's made or changed. Load or remove scripts here.

###### Parameters

###### consent

[`Consent`](#consent)

###### Returns

`void`

##### policyHref?

> `optional` **policyHref?**: `string`

Your cookie policy. Linked from the banner and the settings dialog.

##### storage?

> `optional` **storage?**: [`ConsentStorage`](#consentstorage)

Where the choice is kept. Default: localStorage under "tropes-consent".

##### version?

> `optional` **version?**: `string`

Change this when the categories change, to ask everyone again. Default "1".

***

### ConsentController

#### Methods

##### destroy()

> **destroy**(): `void`

###### Returns

`void`

##### get()

> **get**(): [`Consent`](#consent) \| `null`

The current choice, or null if none has been made (optional cookies are off).

###### Returns

[`Consent`](#consent) \| `null`

##### has()

> **has**(`category`): `boolean`

True if this category may be used now. Required categories always are.

###### Parameters

###### category

`string`

###### Returns

`boolean`

##### openSettings()

> **openSettings**(): `void`

Open the settings dialog, e.g. from a "Cookie settings" link in your footer.

###### Returns

`void`

##### reset()

> **reset**(): `void`

Forget the choice and show the banner again.

###### Returns

`void`

***

### ConsentLabels

#### Properties

##### accept

> **accept**: `string`

##### accepted

> **accepted**: `string`

##### alwaysOn

> **alwaysOn**: `string`

##### cancel

> **cancel**: `string`

##### change

> **change**: `string`

##### choose

> **choose**: `string`

##### dialogTitle

> **dialogTitle**: `string`

##### heading

> **heading**: `string`

##### hide

> **hide**: `string`

##### message

> **message**: `string`

##### policy

> **policy**: `string`

##### region

> **region**: `string`

##### reject

> **reject**: `string`

##### rejected

> **rejected**: `string`

##### save

> **save**: `string`

##### saved

> **saved**: `string`

***

### ConsentStorage

#### Methods

##### clear()

> **clear**(): `void`

###### Returns

`void`

##### get()

> **get**(): [`Consent`](#consent) \| `null`

###### Returns

[`Consent`](#consent) \| `null`

##### set()

> **set**(`consent`): `void`

###### Parameters

###### consent

[`Consent`](#consent)

###### Returns

`void`

## Functions

### defineConsent()

> **defineConsent**(`config`): [`ConsentConfig`](#consentconfig)

#### Parameters

##### config

[`ConsentConfig`](#consentconfig)

#### Returns

[`ConsentConfig`](#consentconfig)

***

### localStorageConsent()

> **localStorageConsent**(`key?`): [`ConsentStorage`](#consentstorage)

#### Parameters

##### key?

`string` = `"tropes-consent"`

#### Returns

[`ConsentStorage`](#consentstorage)

***

### setupConsent()

> **setupConsent**(`config`): [`ConsentController`](#consentcontroller)

A cookie banner that asks before setting optional cookies, following the GOV.UK pattern:
accept and reject are equally prominent buttons, the banner sits first in the page (not a
modal, never takes focus on load), and after a choice a short confirmation replaces it and
takes focus. "Choose" opens a native modal <dialog> with a labelled checkbox per category;
required ones are shown as always on. Unstyled except trope-consent* classes.

#### Parameters

##### config

[`ConsentConfig`](#consentconfig)

#### Returns

[`ConsentController`](#consentcontroller)
