[**tropes**](../index.md)

***

[tropes](../index.md) / auth

# auth

## Namespaces

- [StandardSchemaV1](namespaces/StandardSchemaV1.md)

## Classes

### TropeAuthElement

<trope-auth>: give it a config (and optionally a renderer) as properties.
Renders into light DOM. Fires "trope-auth:success" and "trope-auth:error" (bubbling,
composed) after each submit attempt.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeAuthElement**(): [`TropeAuthElement`](#tropeauthelement)

###### Returns

[`TropeAuthElement`](#tropeauthelement)

###### Inherited from

`HTMLElement.constructor`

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

> **get** **controller**(): [`AuthController`](#authcontroller) \| `undefined`

###### Returns

[`AuthController`](#authcontroller) \| `undefined`

##### renderer

###### Get Signature

> **get** **renderer**(): [`AuthRenderer`](#authrenderer)

###### Returns

[`AuthRenderer`](#authrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`AuthRenderer`](#authrenderer)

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

Show a confirm-password field. Sign-up only. Default true.

##### identifier?

> `optional` **identifier?**: [`Identifier`](#identifier-1)

What the user identifies with. Default "email".

##### labels?

> `optional` **labels?**: `Partial`\<[`AuthLabels`](#authlabels)\>

##### links?

> `optional` **links?**: `object`

Links rendered under the form. Each is omitted unless given.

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

##### onSubmit

> **onSubmit**: (`values`) => `void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

Called with valid values. Return (or resolve) a SubmitResult to show errors; throwing shows
the generic submitFailed message.

###### Parameters

###### values

[`AuthValues`](#authvalues)

###### Returns

`void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

##### password?

> `optional` **password?**: `object`

Password rules. minLength defaults to 8 in sign-up mode and is not checked on sign-in.

###### minLength?

> `optional` **minLength?**: `number`

##### rememberMe?

> `optional` **rememberMe?**: `boolean`

Show a "remember me" checkbox. Sign-in only. Default false.

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](#standardschemav1)\<`unknown`, `unknown`\>

Extra validation over all values, run after the built-in rules pass. Any Standard Schema.

***

### AuthController

#### Properties

##### config

> `readonly` **config**: [`AuthConfig`](#authconfig)

##### fields

> `readonly` **fields**: readonly [`FieldSpec`](#fieldspec)[]

##### labels

> `readonly` **labels**: [`AuthLabels`](#authlabels)

#### Methods

##### getState()

> **getState**(): [`AuthState`](#authstate)

###### Returns

[`AuthState`](#authstate)

##### setValue()

> **setValue**(`name`, `value`): `void`

###### Parameters

###### name

[`FieldName`](#fieldname)

###### value

`string` \| `boolean`

###### Returns

`void`

##### submit()

> **submit**(): `Promise`\<`boolean`\>

Validate everything and call onSubmit if valid. Resolves true on success.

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

Validate one field, e.g. when the user leaves it.

###### Parameters

###### name

[`FieldName`](#fieldname)

###### Returns

`void`

***

### AuthEventDetail

#### Properties

##### state

> **state**: [`AuthState`](#authstate)

***

### AuthLabels

#### Properties

##### confirmPassword

> **confirmPassword**: `string`

##### email

> **email**: `string`

##### forgotPassword

> **forgotPassword**: `string`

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

#### Properties

##### invalidEmail

> **invalidEmail**: `string`

##### mismatch

> **mismatch**: `string`

##### required

> **required**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### submitFailed

> **submitFailed**: `string`

##### tooShort

> **tooShort**: (`label`, `minLength`) => `string`

###### Parameters

###### label

`string`

###### minLength

`number`

###### Returns

`string`

***

### AuthRenderer

An adapter that draws an auth controller into a host element. Returns a function that removes
what it drew. Semantic HTML is the first; component-library renderers implement the same shape.

#### Methods

##### mount()

> **mount**(`host`, `controller`): () => `void`

###### Parameters

###### host

`HTMLElement`

###### controller

[`AuthController`](#authcontroller)

###### Returns

() => `void`

***

### AuthState

#### Properties

##### errors

> **errors**: `Partial`\<`Record`\<[`FieldName`](#fieldname), `string`\>\>

##### formError?

> `optional` **formError?**: `string`

##### status

> **status**: [`SubmitStatus`](#submitstatus)

##### values

> **values**: [`AuthValues`](#authvalues)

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

### FieldSpec

#### Properties

##### autocomplete

> **autocomplete**: `string`

##### kind

> **kind**: [`FieldKind`](#fieldkind)

##### label

> **label**: `string`

##### minLength?

> `optional` **minLength?**: `number`

##### name

> **name**: [`FieldName`](#fieldname)

##### required

> **required**: `boolean`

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

> **AuthMode** = `"sign-in"` \| `"sign-up"` \| `"reset"`

***

### FieldKind

> **FieldKind** = `"text"` \| `"email"` \| `"password"` \| `"checkbox"`

***

### FieldName

> **FieldName** = [`Identifier`](#identifier-1) \| `"password"` \| `"confirmPassword"` \| `"rememberMe"`

***

### Identifier

> **Identifier** = `"email"` \| `"username"`

***

### SubmitStatus

> **SubmitStatus** = `"idle"` \| `"submitting"` \| `"success"` \| `"error"`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`AuthRenderer`](#authrenderer)

Plain semantic HTML: a <form> with real <label>s, autocomplete tokens, aria-invalid and
aria-describedby error text, and a live region for form-level errors. Unstyled except for
class names (trope-auth, trope-auth__field, ...) the host page can target.

## Functions

### createAuthController()

> **createAuthController**(`config`): [`AuthController`](#authcontroller)

#### Parameters

##### config

[`AuthConfig`](#authconfig)

#### Returns

[`AuthController`](#authcontroller)

***

### defineAuth()

> **defineAuth**(`config`): [`AuthConfig`](#authconfig)

#### Parameters

##### config

[`AuthConfig`](#authconfig)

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

### deriveFields()

> **deriveFields**(`config`): [`FieldSpec`](#fieldspec)[]

#### Parameters

##### config

[`AuthConfig`](#authconfig)

#### Returns

[`FieldSpec`](#fieldspec)[]
