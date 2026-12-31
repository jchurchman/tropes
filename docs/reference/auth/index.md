[**tropes**](../index.md)

***

[tropes](../index.md) / auth

# auth

## Namespaces

- [StandardSchemaV1](namespaces/StandardSchemaV1.md)

## Classes

### TropeAuthElement

<trope-auth>: give it a config as a property. Draws, in light DOM: third-party sign-in buttons
(sign-in and sign-up, when `providers` is set), the form (by the form trope, so it shares its
validation, error summary and accessibility), and the links that fit the mode. Fires
"trope-auth:success" and "trope-auth:error" (bubbling, composed) after each submit attempt.
`renderer` swaps how the form part is drawn.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeAuthElement**(): [`TropeAuthElement`](#tropeauthelement)

###### Returns

[`TropeAuthElement`](#tropeauthelement)

###### Inherited from

`BaseElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`AuthConfig`](#authconfig) \| `undefined`

###### Returns

[`AuthConfig`](#authconfig) \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`AuthConfig`](#authconfig) \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`FormController`](#formcontroller) \| `undefined`

###### Returns

[`FormController`](#formcontroller) \| `undefined`

##### renderer

###### Get Signature

> **get** **renderer**(): [`FormRenderer`](#formrenderer)

###### Returns

[`FormRenderer`](#formrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`FormRenderer`](#formrenderer)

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

### AuthConfig

#### Properties

##### confirmPassword?

> `optional` **confirmPassword?**: `boolean`

Show a confirm-password field on sign-up and new-password. Default true.

##### identifier?

> `optional` **identifier?**: [`Identifier`](#identifier-1)

What the user identifies with. Default "email".

##### initialValues?

> `optional` **initialValues?**: `Omit`\<[`AuthValues`](#authvalues), `"password"` \| `"confirmPassword"`\>

What the fields start with. Those the mode doesn't show are ignored. Passwords can't be prefilled.

##### labels?

> `optional` **labels?**: `Partial`\<[`AuthLabels`](#authlabels)\>

##### links?

> `optional` **links?**: `object`

Links under the form, shown only in modes where they make sense.

###### forgotPassword?

> `optional` **forgotPassword?**: `string`

###### signIn?

> `optional` **signIn?**: `string`

###### signUp?

> `optional` **signUp?**: `string`

##### messages?

> `optional` **messages?**: `Partial`\<[`AuthMessages`](#authmessages)\>

##### mode

> **mode**: [`AuthMode`](#authmode)

- "sign-in": identifier, password, optional remember me
- "sign-up": identifier, new password, confirm
- "reset": identifier only (asks for a reset link)
- "new-password": new password and confirm (the page a reset link opens)

##### onProvider?

> `optional` **onProvider?**: (`id`) => `void` \| `Promise`\<`void`\>

Called with a provider's id when its button is pressed. Start your OAuth flow here.

###### Parameters

###### id

`string`

###### Returns

`void` \| `Promise`\<`void`\>

##### onSubmit

> **onSubmit**: (`values`) => `void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

Called with valid values. Return a SubmitResult to show errors; throwing shows a generic message.

###### Parameters

###### values

[`AuthValues`](#authvalues)

###### Returns

`void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

##### password?

> `optional` **password?**: `object`

New-password rules (sign-up and new-password). minLength defaults to 8. Not checked on sign-in.

###### minLength?

> `optional` **minLength?**: `number`

##### providers?

> `optional` **providers?**: [`Provider`](#provider)[]

Third-party sign-in buttons, shown above the form on sign-in and sign-up.

##### rememberMe?

> `optional` **rememberMe?**: `boolean`

Show a "remember me" checkbox on sign-in. Default false.

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](#standardschemav1)\<`unknown`, `unknown`\>

Extra validation over all values, after the built-in rules pass. Any Standard Schema.

***

### AuthEventDetail

#### Properties

##### state

> **state**: [`FormState`](#formstate)

***

### AuthLabels

#### Properties

##### confirmPassword

> **confirmPassword**: `string`

##### continueWith

> **continueWith**: `string`

Before each provider's name: "Continue with GitHub".

##### email

> **email**: `string`

##### forgotPassword

> **forgotPassword**: `string`

##### links

> **links**: `string`

Names the list of links under the form.

##### newPassword

> **newPassword**: `string`

##### or

> **or**: `string`

Between the provider buttons and the form.

##### password

> **password**: `string`

##### rememberMe

> **rememberMe**: `string`

##### signIn

> **signIn**: `string`

##### signUp

> **signUp**: `string`

##### submit

> **submit**: `string`

##### submitting

> **submitting**: `string`

##### username

> **username**: `string`

***

### AuthMessages

Named after the browser's `ValidityState` where it has the same check.

#### Extends

- [`FormMessages`](../form.md#formmessages)

#### Properties

##### badInput

> **badInput**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`badInput`](../form.md#badinput)

##### checkRequired

> **checkRequired**: (`label`) => `string`

A required single checkbox, such as agreeing to terms.

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`checkRequired`](../form.md#checkrequired)

##### chooseRequired

> **chooseRequired**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`chooseRequired`](../form.md#chooserequired)

##### invalidEmail

> **invalidEmail**: `string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`invalidEmail`](../form.md#invalidemail)

##### invalidUrl

> **invalidUrl**: `string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`invalidUrl`](../form.md#invalidurl)

##### mismatch

> **mismatch**: `string`

##### notAnOption

> **notAnOption**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`notAnOption`](../form.md#notanoption)

##### patternMismatch

> **patternMismatch**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`patternMismatch`](../form.md#patternmismatch)

##### rangeOverflow

> **rangeOverflow**: (`label`, `max`) => `string`

###### Parameters

###### label

`string`

###### max

`string` \| `number`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`rangeOverflow`](../form.md#rangeoverflow)

##### rangeUnderflow

> **rangeUnderflow**: (`label`, `min`) => `string`

`min` is text for a date or time.

###### Parameters

###### label

`string`

###### min

`string` \| `number`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`rangeUnderflow`](../form.md#rangeunderflow)

##### required

> **required**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`required`](../form.md#required-5)

##### stepMismatch

> **stepMismatch**: (`label`, `step`, `min?`) => `string`

###### Parameters

###### label

`string`

###### step

`number`

###### min?

`number`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`stepMismatch`](../form.md#stepmismatch)

##### submitFailed

> **submitFailed**: `string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`submitFailed`](../form.md#submitfailed)

##### tooLong

> **tooLong**: (`label`, `max`) => `string`

###### Parameters

###### label

`string`

###### max

`number`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`tooLong`](../form.md#toolong)

##### tooShort

> **tooShort**: (`label`, `min`) => `string`

###### Parameters

###### label

`string`

###### min

`number`

###### Returns

`string`

###### Inherited from

[`FormMessages`](../form.md#formmessages).[`tooShort`](../form.md#tooshort)

***

### AuthValues

#### Properties

##### confirmPassword?

> `optional` **confirmPassword?**: `string`

##### email?

> `optional` **email?**: `string`

##### password?

> `optional` **password?**: `string`

##### rememberMe?

> `optional` **rememberMe?**: `boolean`

##### username?

> `optional` **username?**: `string`

***

### FormController

#### Properties

##### config

> `readonly` **config**: [`FormConfig`](../form.md#formconfig)

##### fields

> `readonly` **fields**: readonly [`ResolvedField`](../form.md#resolvedfield)[]

##### labels

> `readonly` **labels**: [`FormLabels`](../form.md#formlabels)

#### Methods

##### cancel()

> **cancel**(): `void`

The Cancel button: calls the config's onCancel.

###### Returns

`void`

##### getState()

> **getState**(): [`FormState`](#formstate)

###### Returns

[`FormState`](#formstate)

##### isGroupVisible()

> **isGroupVisible**(`group`): `boolean`

###### Parameters

###### group

[`FieldGroup`](../form.md#fieldgroup)

###### Returns

`boolean`

##### isVisible()

> **isVisible**(`field`): `boolean`

###### Parameters

###### field

[`ResolvedField`](../form.md#resolvedfield)

###### Returns

`boolean`

##### output()

> **output**(): [`Values`](../form.md#values-1)

The values onSubmit would receive: visible fields that aren't disabled, numbers as numbers.

###### Returns

[`Values`](../form.md#values-1)

##### reset()

> **reset**(): `void`

###### Returns

`void`

##### setValue()

> **setValue**(`name`, `value`): `void`

###### Parameters

###### name

`string`

###### value

`unknown`

###### Returns

`void`

##### showErrors()

> **showErrors**(`errors`, `formError?`): `void`

Show errors that came from elsewhere (say, a later step's submit) as if a submit had failed:
they fill the error summary, which takes focus, and stay until each field changes.

###### Parameters

###### errors

`Record`\<`string`, `string`\>

###### formError?

`string`

###### Returns

`void`

##### submit()

> **submit**(): `Promise`\<`boolean`\>

Validate, then call onSubmit. Resolves true on success.

###### Returns

`Promise`\<`boolean`\>

##### subscribe()

> **subscribe**(`listener`): () => `void`

###### Parameters

###### listener

(`state`) => `void`

###### Returns

() => `void`

##### touch()

> **touch**(`name`): `void`

Validate one field, e.g. when the person leaves it.

###### Parameters

###### name

`string`

###### Returns

`void`

***

### FormRenderer

#### Methods

##### mount()

> **mount**(`host`, `controller`): () => `void`

###### Parameters

###### host

`HTMLElement`

###### controller

[`FormController`](#formcontroller)

###### Returns

() => `void`

***

### FormState

#### Properties

##### errors

> **errors**: `Record`\<`string`, `string`\>

##### failedSubmits

> **failedSubmits**: `number`

Increases on every failed submit, so renderers know to move focus to the summary.

##### formError?

> `optional` **formError?**: `string`

Shown in the error summary along with the field errors.

##### status

> **status**: [`SubmitStatus`](../form.md#submitstatus)

##### unsaved

> **unsaved**: `boolean`

A visible field differs from its initial value, or from what was last submitted. False while
onSubmit runs, so the app can navigate there; true again if it fails.

##### values

> **values**: [`Values`](../form.md#values-1)

What's in each input: strings, booleans for checkboxes, string arrays for checkbox groups.

***

### Provider

#### Properties

##### id

> **id**: `string`

Passed to onProvider, e.g. "github".

##### label

> **label**: `string`

The provider's name, e.g. "GitHub". The button reads "Continue with GitHub".

***

### StandardSchemaV1

#### Type Parameters

##### Input

`Input` = `unknown`

##### Output

`Output` = `Input`

#### Properties

##### ~standard

> `readonly` **~standard**: [`Props`](namespaces/StandardSchemaV1.md#props)\<`Input`, `Output`\>

***

### SubmitResult

#### Properties

##### error?

> `optional` **error?**: `string`

##### fieldErrors?

> `optional` **fieldErrors?**: `Partial`\<`Record`\<[`FieldName`](#fieldname), `string`\>\>

## Type Aliases

### AuthMode

> **AuthMode** = `"sign-in"` \| `"sign-up"` \| `"reset"` \| `"new-password"`

***

### AuthValuesOf

> **AuthValuesOf**\<`Mode`, `Id`, `Confirm`, `Remember`\> = [`AuthMode`](#authmode) *extends* `Mode` ? [`AuthValues`](#authvalues) : `Mode` *extends* [`AuthMode`](#authmode) ? `Resolve`\<(`Mode` *extends* `"new-password"` ? `object` : [`Identifier`](#identifier-1) *extends* `Id` ? `Pick`\<[`AuthValues`](#authvalues), [`Identifier`](#identifier-1)\> : `Record`\<`Id`, `string`\>) & (`Mode` *extends* `"reset"` ? `object` : `object`) & (`Mode` *extends* `"sign-up"` \| `"new-password"` ? `When`\<`Confirm`, \{ `confirmPassword`: `string`; \}\> : `object`) & (`Mode` *extends* `"sign-in"` ? `When`\<`Remember`, \{ `rememberMe`: `boolean`; \}\> : `object`)\> : `never`

What `onSubmit` gets in a mode. A mode or option only known at runtime makes its values optional.

#### Type Parameters

##### Mode

`Mode` *extends* [`AuthMode`](#authmode)

##### Id

`Id` *extends* [`Identifier`](#identifier-1)

##### Confirm

`Confirm` *extends* `boolean`

##### Remember

`Remember` *extends* `boolean`

***

### FieldName

> **FieldName** = [`Identifier`](#identifier-1) \| `"password"` \| `"confirmPassword"` \| `"rememberMe"`

***

### Identifier

> **Identifier** = `"email"` \| `"username"`

## Functions

### authForm()

> **authForm**(`config`): [`FormConfig`](../form.md#formconfig)

An auth config as a form config: the fields each mode needs, with the right input types and
autocomplete tokens, a confirm field that must match, and your onSubmit. Auth is a preset of
the form trope, so it shares its validation, error summary and accessibility.

#### Parameters

##### config

[`AuthConfig`](#authconfig)

#### Returns

[`FormConfig`](../form.md#formconfig)

***

### defineAuth()

> **defineAuth**\<`Mode`, `Id`, `Confirm`, `Remember`\>(`config`): [`AuthConfig`](#authconfig)

An auth config whose `onSubmit` gets exactly the values its mode and options ask for.

#### Type Parameters

##### Mode

`Mode` *extends* [`AuthMode`](#authmode)

##### Id

`Id` *extends* [`Identifier`](#identifier-1) = `"email"`

##### Confirm

`Confirm` *extends* `boolean` = `true`

##### Remember

`Remember` *extends* `boolean` = `false`

#### Parameters

##### config

`Omit`\<[`AuthConfig`](#authconfig), `"onSubmit"` \| `"confirmPassword"` \| `"rememberMe"` \| `"mode"` \| `"identifier"`\> & `object`

#### Returns

[`AuthConfig`](#authconfig)

***

### defineAuthElement()

> **defineAuthElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-auth"`

#### Returns

`void`

***

### resolveLabels()

> **resolveLabels**(`config`): [`AuthLabels`](#authlabels)

#### Parameters

##### config

[`AuthConfig`](#authconfig)

#### Returns

[`AuthLabels`](#authlabels)
