[**tropes**](index.md)

***

[tropes](index.md) / form

# form

## Classes

### TropeFormElement

<trope-form>: give it a config (and optionally a renderer) as properties. Light DOM. Fires
"trope-form:success" and "trope-form:error" (bubbling, composed) after each submit attempt.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeFormElement**(): [`TropeFormElement`](#tropeformelement)

###### Returns

[`TropeFormElement`](#tropeformelement)

###### Inherited from

`HTMLElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`FormConfig`](#formconfig) \| `undefined`

###### Returns

[`FormConfig`](#formconfig) \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`FormConfig`](#formconfig) \| `undefined`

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

### CheckboxField

#### Extends

- `FieldBase`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"checkbox"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### ChoiceField

#### Extends

- `FieldBase`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"select"` \| `"radio"` \| `"checkboxes"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### options

> **options**: (`string` \| [`Option`](#option))[]

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### Combobox

#### Properties

##### element

> **element**: `HTMLElement`

The wrapper to insert where the input was; it holds the input, the listbox and a status region.

#### Methods

##### close()

> **close**(): `void`

###### Returns

`void`

##### destroy()

> **destroy**(): `void`

###### Returns

`void`

***

### ComboboxField

#### Extends

- `FieldBase`

#### Properties

##### allowCustom?

> `optional` **allowCustom?**: `boolean`

Accept text that isn't one of the options. Default false: the value must be an option.

##### autocomplete?

> `optional` **autocomplete?**: `string`

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"combobox"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### options

> **options**: (`string` \| [`Option`](#option))[] \| ((`query`) => [`Option`](#option)[] \| `Promise`\<[`Option`](#option)[]\>)

A fixed list, or a function that finds options for what's been typed.

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### ComboboxSetup

#### Properties

##### debounce?

> `optional` **debounce?**: `number`

Wait this long after typing before asking an async source. Default 150ms.

##### input

> **input**: `HTMLInputElement`

A labelled text input. The combobox takes it over; focus never leaves it.

##### labels

> **labels**: `object`

###### noResults

> **noResults**: `string`

###### results

> **results**: (`n`) => `string`

###### Parameters

###### n

`number`

###### Returns

`string`

##### onSelect

> **onSelect**: (`option`) => `void`

An option was picked (Enter, click).

###### Parameters

###### option

[`Option`](#option)

###### Returns

`void`

##### onText

> **onText**: (`text`) => `void`

The text changed by typing.

###### Parameters

###### text

`string`

###### Returns

`void`

##### source

> **source**: (`query`) => [`Option`](#option)[] \| `Promise`\<[`Option`](#option)[]\>

Finds options for what's been typed. Called with "" to list everything.

###### Parameters

###### query

`string`

###### Returns

[`Option`](#option)[] \| `Promise`\<[`Option`](#option)[]\>

***

### DateField

#### Extends

- `FieldBase`

#### Properties

##### autocomplete?

> `optional` **autocomplete?**: `string`

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"date"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### max?

> `optional` **max?**: `string`

##### min?

> `optional` **min?**: `string`

ISO dates, YYYY-MM-DD.

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### FieldGroup

Fields grouped under a heading, drawn as a <fieldset> with a <legend>.

#### Properties

##### fields

> **fields**: [`FieldSpec`](#fieldspec)[]

##### group

> **group**: `string`

##### hint?

> `optional` **hint?**: `string`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

***

### FormConfig

#### Properties

##### description?

> `optional` **description?**: `string`

What the form does, for agents (and as the form's accessible description if `title` is unset).

##### fields

> **fields**: ([`FieldSpec`](#fieldspec) \| [`FieldGroup`](#fieldgroup))[]

##### initialValues?

> `optional` **initialValues?**: [`Values`](#values-2)

##### labels?

> `optional` **labels?**: `Partial`\<[`FormLabels`](#formlabels)\>

##### mark?

> `optional` **mark?**: `"required"` \| `"optional"`

Which fields carry a visible marker. Default "optional": most fields are required, so mark the exceptions.

##### messages?

> `optional` **messages?**: `Partial`\<[`FormMessages`](#formmessages)\>

##### name

> **name**: `string`

Short machine name, e.g. "contact". Names the agent tool: submit_contact.

##### onCancel?

> `optional` **onCancel?**: () => `void`

Adds a Cancel button.

###### Returns

`void`

##### onSubmit

> **onSubmit**: (`values`) => `void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](auth/index.md#standardschemav1)\<`unknown`, `unknown`\>

Any Standard Schema, run over all values after the built-in checks pass.

##### title?

> `optional` **title?**: `string`

Accessible name for the form. Usually the page's heading text.

***

### FormController

#### Properties

##### config

> `readonly` **config**: [`FormConfig`](#formconfig)

##### fields

> `readonly` **fields**: readonly [`ResolvedField`](#resolvedfield)[]

##### labels

> `readonly` **labels**: [`FormLabels`](#formlabels)

#### Methods

##### getState()

> **getState**(): [`FormState`](#formstate)

###### Returns

[`FormState`](#formstate)

##### isVisible()

> **isVisible**(`field`): `boolean`

###### Parameters

###### field

[`ResolvedField`](#resolvedfield)

###### Returns

`boolean`

##### optionLabel()

> **optionLabel**(`name`, `value`): `string` \| `undefined`

The label for a combobox value, if the core has seen it.

###### Parameters

###### name

`string`

###### value

`string`

###### Returns

`string` \| `undefined`

##### output()

> **output**(): [`Values`](#values-2)

The values onSubmit would receive: visible fields only, numbers as numbers.

###### Returns

[`Values`](#values-2)

##### rememberOptions()

> **rememberOptions**(`name`, `options`): `void`

Tell the core about options a combobox has shown, so it can check the value is one of them.

###### Parameters

###### name

`string`

###### options

[`Option`](#option)[]

###### Returns

`void`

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

### FormEventDetail

#### Properties

##### state

> **state**: [`FormState`](#formstate)

##### values

> **values**: `Record`\<`string`, `unknown`\>

The values onSubmit received (on success) or would have received.

***

### FormLabels

#### Properties

##### cancel

> **cancel**: `string`

##### choose

> **choose**: `string`

The empty first choice in a select.

##### errorPrefix

> **errorPrefix**: `string`

Read before each error message, for screen readers.

##### noResults

> **noResults**: `string`

##### optional

> **optional**: `string`

##### required

> **required**: `string`

##### results

> **results**: (`n`) => `string`

###### Parameters

###### n

`number`

###### Returns

`string`

##### submit

> **submit**: `string`

##### submitting

> **submitting**: `string`

##### summaryTitle

> **summaryTitle**: `string`

***

### FormMessages

#### Properties

##### checkRequired

> **checkRequired**: (`label`) => `string`

A required single checkbox, such as agreeing to terms.

###### Parameters

###### label

`string`

###### Returns

`string`

##### chooseRequired

> **chooseRequired**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### invalidEmail

> **invalidEmail**: `string`

##### invalidNumber

> **invalidNumber**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### invalidUrl

> **invalidUrl**: `string`

##### notAnOption

> **notAnOption**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### pattern

> **pattern**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### required

> **required**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### submitFailed

> **submitFailed**: `string`

##### tooLarge

> **tooLarge**: (`label`, `max`) => `string`

###### Parameters

###### label

`string`

###### max

`string` \| `number`

###### Returns

`string`

##### tooLong

> **tooLong**: (`label`, `max`) => `string`

###### Parameters

###### label

`string`

###### max

`number`

###### Returns

`string`

##### tooShort

> **tooShort**: (`label`, `min`) => `string`

###### Parameters

###### label

`string`

###### min

`number`

###### Returns

`string`

##### tooSmall

> **tooSmall**: (`label`, `min`) => `string`

###### Parameters

###### label

`string`

###### min

`string` \| `number`

###### Returns

`string`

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

> **status**: [`SubmitStatus`](#submitstatus)

##### values

> **values**: [`Values`](#values-2)

What's in each input: strings, booleans for checkboxes, string arrays for checkbox groups.

***

### FormTool

#### Properties

##### tool

> **tool**: [`ToolDefinition`](list-detail.md#tooldefinition)

#### Methods

##### call()

> **call**(`args`): `Promise`\<\{ `ok`: `true`; \} \| \{ `error?`: `string`; `errors`: `Record`\<`string`, `string`\>; `ok`: `false`; \}\>

Submit the form as an agent: the same checks, the same schema and the same onSubmit a person's
submit goes through. Never throws for bad input; returns what went wrong instead.

###### Parameters

###### args

`Record`\<`string`, `unknown`\>

###### Returns

`Promise`\<\{ `ok`: `true`; \} \| \{ `error?`: `string`; `errors`: `Record`\<`string`, `string`\>; `ok`: `false`; \}\>

***

### NumberField

#### Extends

- `FieldBase`

#### Properties

##### autocomplete?

> `optional` **autocomplete?**: `string`

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"number"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### max?

> `optional` **max?**: `number`

##### min?

> `optional` **min?**: `number`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### step?

> `optional` **step?**: `number`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### Option

#### Properties

##### label

> **label**: `string`

##### value

> **value**: `string`

***

### ResolvedField

#### Properties

##### group?

> `optional` **group?**: [`FieldGroup`](#fieldgroup)

The group it sits in, if any.

##### spec

> **spec**: [`FieldSpec`](#fieldspec)

***

### SubmitResult

#### Properties

##### error?

> `optional` **error?**: `string`

Shown in the error summary at the top.

##### fieldErrors?

> `optional` **fieldErrors?**: `Record`\<`string`, `string`\>

***

### TextField

#### Extends

- `FieldBase`

#### Properties

##### autocomplete?

> `optional` **autocomplete?**: `string`

An HTML autocomplete token, e.g. "given-name", "street-address", "new-password".

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### kind

> **kind**: `"email"` \| `"password"` \| `"text"` \| `"textarea"` \| `"tel"` \| `"url"`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### maxLength?

> `optional` **maxLength?**: `number`

##### minLength?

> `optional` **minLength?**: `number`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### pattern?

> `optional` **pattern?**: `RegExp`

##### patternMessage?

> `optional` **patternMessage?**: `string`

Shown when `pattern` doesn't match.

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### rows?

> `optional` **rows?**: `number`

Visible rows, for textarea.

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-2)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-2)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

## Type Aliases

### FieldKind

> **FieldKind** = `"text"` \| `"email"` \| `"url"` \| `"tel"` \| `"password"` \| `"number"` \| `"date"` \| `"textarea"` \| `"select"` \| `"combobox"` \| `"radio"` \| `"checkbox"` \| `"checkboxes"`

***

### FieldSpec

> **FieldSpec** = [`TextField`](#textfield) \| [`NumberField`](#numberfield) \| [`DateField`](#datefield) \| [`ChoiceField`](#choicefield) \| [`ComboboxField`](#comboboxfield) \| [`CheckboxField`](#checkboxfield)

***

### SubmitStatus

> **SubmitStatus** = `"idle"` \| `"submitting"` \| `"success"` \| `"error"`

***

### Values

> **Values** = `Record`\<`string`, `unknown`\>

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`FormRenderer`](#formrenderer)

Semantic HTML built for accessibility first:
- every control has a real <label>; radio and checkbox groups are a <fieldset> with a <legend>;
- hints and errors are tied to their control with aria-describedby, errors sit between the
  label and the control and start with a hidden "Error:";
- optional (or required) fields are marked in words, not just a symbol;
- a failed submit shows an error summary at the top and moves focus to it; each entry links to
  its field, and following the link focuses the field;
- no positive tabindex anywhere: tab order is reading order. The submit button is never
  disabled; a second submit while one is running is ignored.
Unstyled except for trope-form* class names.

## Functions

### attachCombobox()

> **attachCombobox**(`setup`): [`Combobox`](#combobox)

The ARIA combobox pattern with a listbox popup and list autocomplete
(https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Focus stays in the input; the highlighted
option is announced through aria-activedescendant. ↓/↑ open the list and move through it
(wrapping), Alt+↓ opens it without moving, Enter picks the highlighted option, Escape closes
the list or, when it's closed, clears the text. Tab leaves normally; options are never tab
stops. The number of matches is announced in a status region.

#### Parameters

##### setup

[`ComboboxSetup`](#comboboxsetup)

#### Returns

[`Combobox`](#combobox)

***

### createFormController()

> **createFormController**(`config`): [`FormController`](#formcontroller)

#### Parameters

##### config

[`FormConfig`](#formconfig)

#### Returns

[`FormController`](#formcontroller)

***

### createFormTool()

> **createFormTool**(`config`): [`FormTool`](#formtool)

The form as a tool an agent can call: `submit_<name>`, with a JSON Schema built from the fields.

#### Parameters

##### config

[`FormConfig`](#formconfig)

#### Returns

[`FormTool`](#formtool)

***

### defineForm()

> **defineForm**(`config`): [`FormConfig`](#formconfig)

#### Parameters

##### config

[`FormConfig`](#formconfig)

#### Returns

[`FormConfig`](#formconfig)

***

### defineFormElement()

> **defineFormElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-form"`

#### Returns

`void`

***

### filterOptions()

> **filterOptions**(`options`): (`query`) => [`Option`](#option)[]

A source over a fixed list: options whose label contains the text, case-insensitively.

#### Parameters

##### options

[`Option`](#option)[]

#### Returns

(`query`) => [`Option`](#option)[]

## References

### JsonSchema

Re-exports [JsonSchema](list-detail.md#jsonschema)

***

### StandardSchemaV1

Re-exports [StandardSchemaV1](auth/index.md#standardschemav1)

***

### ToolDefinition

Re-exports [ToolDefinition](list-detail.md#tooldefinition)
