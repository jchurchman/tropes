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

##### choice

> **choice**: [`Consent`](#consent) \| `null` \| `undefined`

The choice your app has saved: undefined while you're still loading it (nothing is shown), or
null if there isn't one (the banner asks). Change it later with the controller's `choice`.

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

Called with the choice whenever it's made or changed. Save it, and load or remove scripts here.

###### Parameters

###### consent

[`Consent`](#consent)

###### Returns

`void`

##### policyHref?

> `optional` **policyHref?**: `string`

Your cookie policy. Linked from the banner and the settings dialog.

##### version?

> `optional` **version?**: `string`

Change this when the categories change, to ask everyone again. Default "1".

***

### ConsentController

#### Properties

##### choice

> **choice**: [`Consent`](#consent) \| `null` \| `undefined`

The current choice; see the config's `choice`. Set it when your app's copy arrives or changes,
or to null to ask again. No need to set what onChange just gave you.

#### Methods

##### destroy()

> **destroy**(): `void`

###### Returns

`void`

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

## Functions

### defineConsent()

> **defineConsent**(`config`): [`ConsentConfig`](#consentconfig)

#### Parameters

##### config

[`ConsentConfig`](#consentconfig)

#### Returns

[`ConsentConfig`](#consentconfig)

***

### setupConsent()

> **setupConsent**(`config`): [`ConsentController`](#consentcontroller)

A cookie banner that asks before setting optional cookies, following the GOV.UK pattern:
accept and reject are equally prominent buttons, the banner sits first in the page (not a
modal, never takes focus on load), and after a choice a short confirmation replaces it and
takes focus. "Choose" opens a native modal <dialog> with a labelled checkbox per category;
required ones are shown as always on. Unstyled except trope-consent* classes. Your app keeps the
choice: pass it in as `choice`, and save what `onChange` gives you.

#### Parameters

##### config

[`ConsentConfig`](#consentconfig)

#### Returns

[`ConsentController`](#consentcontroller)
