[**tropes**](index.md)

***

[tropes](index.md) / form

# form

## Classes

### TropeFormElement

<trope-form>: give it a config (and optionally a renderer) as properties. Light DOM. Fires
"trope-form:success" and "trope-form:error" (bubbling, composed) after each submit attempt.

#### Extends

- `BaseElement`

#### Constructors

##### Constructor

> **new TropeFormElement**(): [`TropeFormElement`](#tropeformelement)

###### Returns

[`TropeFormElement`](#tropeformelement)

###### Inherited from

`BaseElement.constructor`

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

> **get** **controller**(): [`FormController`](auth/index.md#formcontroller) \| `undefined`

###### Returns

[`FormController`](auth/index.md#formcontroller) \| `undefined`

##### renderer

###### Get Signature

> **get** **renderer**(): [`FormRenderer`](auth/index.md#formrenderer)

###### Returns

[`FormRenderer`](auth/index.md#formrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`FormRenderer`](auth/index.md#formrenderer)

###### Returns

`void`

##### unsaved

###### Get Signature

> **get** **unsaved**(): `boolean`

Whether leaving now would lose changes. False while a submit is being saved, and after it.

###### Returns

`boolean`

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

One checkbox: its value is a boolean.

#### Extends

- `FieldBase`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

##### label

> **label**: `string`

###### Inherited from

`FieldBase.label`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`FieldBase.name`

##### options?

> `optional` **options?**: `undefined`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### type

> **type**: `"checkbox"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### CheckboxGroupField

A checkbox with `options` is a group: its value is an array of those checked.

#### Extends

- `FieldBase`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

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

> **options**: readonly (`string` \| [`Option`](list-detail.md#option))[]

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### type

> **type**: `"checkbox"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### ChoiceField

#### Extends

- `FieldBase`
- `Attributes`\<`HTMLSelectElement`, `"autocomplete"`\>

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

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

> **options**: readonly (`string` \| [`Option`](list-detail.md#option))[]

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`FieldBase.required`

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### type

> **type**: `"select"` \| `"radio"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### DateField

`min` and `max` are written as the value is: "2026-12-31", "09:30" or "2026-12-31T09:30".

#### Extends

- `FieldBase`
- `Attributes`\<`HTMLInputElement`, `"autocomplete"` \| `"readOnly"` \| `"min"` \| `"max"`\>

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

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

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### type

> **type**: `"date"` \| `"time"` \| `"datetime-local"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### FieldGroup

Fields grouped under a heading, drawn as a <fieldset> with a <legend>.

#### Properties

##### fields

> **fields**: readonly [`FieldSpec`](#fieldspec)[]

##### hint?

> `optional` **hint?**: `string`

##### legend

> **legend**: `string`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

###### Parameters

###### values

[`Values`](#values-1)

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

> `optional` **initialValues?**: [`Values`](#values-1)

##### labels?

> `optional` **labels?**: `Partial`\<[`FormLabels`](#formlabels)\>

##### mark?

> `optional` **mark?**: `"optional"` \| `"required"`

Which fields carry a visible marker. Default "optional": most fields are required, so mark the exceptions.

##### messages?

> `optional` **messages?**: `Partial`\<[`FormMessages`](#formmessages)\>

##### name

> **name**: `string`

Short machine name, e.g. "contact". Names the agent tool: submit_contact.

##### onCancel?

> `optional` **onCancel?**: (`unsaved`) => `void`

Adds a Cancel button. `unsaved` says whether there are changes, so you can ask before dropping them.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

##### onSubmit

> **onSubmit**: (`values`) => `void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`void` \| [`SubmitResult`](#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](#submitresult)\>

##### onUnsaved?

> `optional` **onUnsaved?**: (`unsaved`) => `void`

Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](auth/index.md#standardschemav1)\<`unknown`, `unknown`\>

Any Standard Schema, run over all values after the built-in checks pass.

##### title?

> `optional` **title?**: `string`

Accessible name for the form. Usually the page's heading text.

***

### FormEventDetail

#### Properties

##### state

> **state**: [`FormState`](auth/index.md#formstate)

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

##### optional

> **optional**: `string`

##### required

> **required**: `string`

##### submit

> **submit**: `string`

##### submitting

> **submitting**: `string`

##### summaryTitle

> **summaryTitle**: `string`

***

### FormMessages

Named after the browser's `ValidityState` where it has the same check.

#### Extended by

- [`AuthMessages`](auth/index.md#authmessages)

#### Properties

##### badInput

> **badInput**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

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

##### invalidUrl

> **invalidUrl**: `string`

##### notAnOption

> **notAnOption**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### patternMismatch

> **patternMismatch**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

##### rangeOverflow

> **rangeOverflow**: (`label`, `max`) => `string`

###### Parameters

###### label

`string`

###### max

`string` \| `number`

###### Returns

`string`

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

##### required

> **required**: (`label`) => `string`

###### Parameters

###### label

`string`

###### Returns

`string`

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

##### submitFailed

> **submitFailed**: `string`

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

`min`, `max` and `step` are numbers here, where the DOM has them as text.

#### Extends

- `FieldBase`
- `Attributes`\<`HTMLInputElement`, `"autocomplete"` \| `"placeholder"` \| `"readOnly"` \| `"inputMode"`\>

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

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

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### step?

> `optional` **step?**: `number` \| `"any"`

Values must be this far apart, counted from `min` or 0. Default "any": no check.

##### type

> **type**: `"number"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### PasswordField

#### Extends

- `InputField`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`InputField.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`InputField.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`InputField.hint`

##### label

> **label**: `string`

###### Inherited from

`InputField.label`

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`InputField.name`

##### patternMessage?

> `optional` **patternMessage?**: `string`

Shown when `pattern` doesn't match.

###### Inherited from

`InputField.patternMessage`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`InputField.required`

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`InputField.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`InputField.showWhen`

##### type

> **type**: `"password"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`InputField.validate`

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

### TextareaField

#### Extends

- `FieldBase`
- `Attributes`\<`HTMLTextAreaElement`, `TextAttributes` \| `"rows"`\>

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`FieldBase.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`FieldBase.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`FieldBase.hint`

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

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`FieldBase.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`FieldBase.showWhen`

##### type

> **type**: `"textarea"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`FieldBase.validate`

***

### TextField

#### Extends

- `InputField`

#### Properties

##### description?

> `optional` **description?**: `string`

Explains the field to agents. Defaults to the hint.

###### Inherited from

`InputField.description`

##### disabled?

> `optional` **disabled?**: `boolean`

As in HTML, a disabled field can't be focused, and isn't checked or submitted.

###### Inherited from

`InputField.disabled`

##### hint?

> `optional` **hint?**: `string`

Help text under the label, read out with the field.

###### Inherited from

`InputField.hint`

##### label

> **label**: `string`

###### Inherited from

`InputField.label`

##### list?

> `optional` **list?**: readonly `string`[]

Suggestions, offered in a native `<datalist>`. Other values are still accepted.

##### name

> **name**: `string`

Key in the submitted values. Must be unique, and safe in an HTML id.

###### Inherited from

`InputField.name`

##### patternMessage?

> `optional` **patternMessage?**: `string`

Shown when `pattern` doesn't match.

###### Inherited from

`InputField.patternMessage`

##### required?

> `optional` **required?**: `boolean`

###### Inherited from

`InputField.required`

##### requiredMessage?

> `optional` **requiredMessage?**: `string`

Shown when a required field is empty. Default: `messages`, worded from the label.

###### Inherited from

`InputField.requiredMessage`

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Show the field only when this returns true. Hidden fields aren't validated or submitted.

###### Parameters

###### values

[`Values`](#values-1)

###### Returns

`boolean`

###### Inherited from

`InputField.showWhen`

##### type

> **type**: `"text"` \| `"email"` \| `"url"` \| `"tel"`

##### validate?

> `optional` **validate?**: (`value`, `values`) => `string` \| `undefined`

Extra check after the built-in ones. Return an error message, or nothing.

###### Parameters

###### value

`unknown`

###### values

[`Values`](#values-1)

###### Returns

`string` \| `undefined`

###### Inherited from

`InputField.validate`

## Type Aliases

### Fields

> **Fields** = readonly ([`FieldSpec`](#fieldspec) \| [`FieldGroup`](#fieldgroup))[]

Fields as written in a config: the constraint `defineForm` and friends infer from.

***

### FieldSpec

> **FieldSpec** = [`TextField`](#textfield) \| [`PasswordField`](#passwordfield) \| [`TextareaField`](#textareafield) \| [`NumberField`](#numberfield) \| [`DateField`](#datefield) \| [`ChoiceField`](#choicefield) \| [`CheckboxField`](#checkboxfield) \| [`CheckboxGroupField`](#checkboxgroupfield)

***

### FieldType

> **FieldType** = [`FieldSpec`](#fieldspec)\[`"type"`\]

***

### StepValues

> **StepValues**\<`S`\> = `FromEntries`\<`StepEntry`\<`S`\[`number`\]\>\>

The same across a wizard's steps.

#### Type Parameters

##### S

`S` *extends* readonly `object`[]

***

### SubmitStatus

> **SubmitStatus** = `"idle"` \| `"submitting"` \| `"success"` \| `"error"`

***

### Values

> **Values** = `Record`\<`string`, `unknown`\>

***

### ValuesOf

> **ValuesOf**\<`F`\> = `FromEntries`\<`EntryOf`\<`F`\[`number`\], `false`\>\>

What `onSubmit` gets for these fields: each value typed by its field's type and options, and
optional when its `showWhen` (or its group's) can hide it. Fields made at runtime give `Values`.

#### Type Parameters

##### F

`F` *extends* [`Fields`](#fields-2)

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`FormRenderer`](auth/index.md#formrenderer)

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

### createFormController()

> **createFormController**(`config`): [`FormController`](auth/index.md#formcontroller)

#### Parameters

##### config

[`FormConfig`](#formconfig)

#### Returns

[`FormController`](auth/index.md#formcontroller)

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

> **defineForm**\<`F`\>(`config`): [`FormConfig`](#formconfig)

A form config whose `onSubmit` knows its values from `fields`, and where a misspelled option or field
name is a type error. Put `fields` before `onSubmit`.

#### Type Parameters

##### F

`F` *extends* [`Fields`](#fields-2)

#### Parameters

##### config

`Omit`\<[`FormConfig`](#formconfig), `"fields"` \| `"initialValues"` \| `"onSubmit"`\> & `object`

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

## References

### FormController

Re-exports [FormController](auth/index.md#formcontroller)

***

### FormRenderer

Re-exports [FormRenderer](auth/index.md#formrenderer)

***

### FormState

Re-exports [FormState](auth/index.md#formstate)

***

### JsonSchema

Re-exports [JsonSchema](list-detail.md#jsonschema)

***

### Option

Re-exports [Option](list-detail.md#option)

***

### StandardSchemaV1

Re-exports [StandardSchemaV1](auth/index.md#standardschemav1)

***

### ToolDefinition

Re-exports [ToolDefinition](list-detail.md#tooldefinition)
