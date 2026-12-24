[**tropes**](index.md)

***

[tropes](index.md) / wizard

# wizard

## Classes

### TropeWizardElement

<trope-wizard>: give it a config as a property. Light DOM. Fires "trope-wizard:step" when
another step (or the review) opens, and "trope-wizard:success" / "trope-wizard:error" after the
final submit. All bubble and are composed.

#### Extends

- `HTMLElement`

#### Constructors

##### Constructor

> **new TropeWizardElement**(): [`TropeWizardElement`](#tropewizardelement)

###### Returns

[`TropeWizardElement`](#tropewizardelement)

###### Inherited from

`HTMLElement.constructor`

#### Accessors

##### config

###### Get Signature

> **get** **config**(): [`WizardConfig`](#wizardconfig) \| `undefined`

###### Returns

[`WizardConfig`](#wizardconfig) \| `undefined`

###### Set Signature

> **set** **config**(`config`): `void`

###### Parameters

###### config

[`WizardConfig`](#wizardconfig) \| `undefined`

###### Returns

`void`

##### controller

###### Get Signature

> **get** **controller**(): [`WizardController`](#wizardcontroller) \| `undefined`

###### Returns

[`WizardController`](#wizardcontroller) \| `undefined`

##### renderer

###### Get Signature

> **get** **renderer**(): [`WizardRenderer`](#wizardrenderer)

###### Returns

[`WizardRenderer`](#wizardrenderer)

###### Set Signature

> **set** **renderer**(`renderer`): `void`

###### Parameters

###### renderer

[`WizardRenderer`](#wizardrenderer)

###### Returns

`void`

##### unsaved

###### Get Signature

> **get** **unsaved**(): `boolean`

Whether leaving now would lose answers. False while the wizard is being submitted, and after it.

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

### WizardConfig

#### Properties

##### description?

> `optional` **description?**: `string`

What finishing it does, for agents.

##### initialValues?

> `optional` **initialValues?**: [`Values`](form.md#values-1)

##### labels?

> `optional` **labels?**: `Partial`\<[`WizardLabels`](#wizardlabels)\>

##### mark?

> `optional` **mark?**: `"required"` \| `"optional"`

##### messages?

> `optional` **messages?**: `Partial`\<[`FormMessages`](form.md#formmessages)\>

##### name

> **name**: `string`

Short machine name, e.g. "onboarding". Names the agent tool: submit_onboarding.

##### onExit?

> `optional` **onExit?**: (`unsaved`) => `void`

Adds a Back button on the first step that calls this (e.g. leave the wizard). `unsaved` says whether there are changes.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

##### onSubmit

> **onSubmit**: (`values`) => `void` \| [`SubmitResult`](form.md#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

Called once, at the end, with every answer from the steps that were shown.

###### Parameters

###### values

[`Values`](form.md#values-1)

###### Returns

`void` \| [`SubmitResult`](form.md#submitresult) \| `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

##### onUnsaved?

> `optional` **onUnsaved?**: (`unsaved`) => `void`

Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener.

###### Parameters

###### unsaved

`boolean`

###### Returns

`void`

##### review?

> `optional` **review?**: `boolean`

End with a "Check your answers" page before submitting. Default true.

##### schema?

> `optional` **schema?**: [`StandardSchemaV1`](auth/index.md#standardschemav1)\<`unknown`, `unknown`\>

Any Standard Schema, run over every answer at the final submit.

##### steps

> **steps**: [`WizardStep`](#wizardstep)[]

##### title

> **title**: `string`

Accessible name for the whole wizard.

***

### WizardController

#### Properties

##### config

> `readonly` **config**: [`WizardConfig`](#wizardconfig)

##### labels

> `readonly` **labels**: [`WizardLabels`](#wizardlabels)

#### Methods

##### answers()

> **answers**(`step`): `object`[]

The answers to show for a step on the review page.

###### Parameters

###### step

[`WizardStep`](#wizardstep)

###### Returns

`object`[]

##### back()

> **back**(`values`): `void`

Leave the step (keeping what was typed, unchecked) for the previous one.

###### Parameters

###### values

[`Values`](form.md#values-1)

###### Returns

`void`

##### change()

> **change**(`field`): `void`

From the review page: change a field's answer.

###### Parameters

###### field

`string`

###### Returns

`void`

##### getState()

> **getState**(): [`WizardState`](#wizardstate)

###### Returns

[`WizardState`](#wizardstate)

##### setDraft()

> **setDraft**(`values`): `void`

What's in the open step's form so far. Call it on every change to the form, so `unsaved` counts it.

###### Parameters

###### values

[`Values`](form.md#values-1)

###### Returns

`void`

##### step()

> **step**(): [`WizardStep`](#wizardstep) \| `undefined`

The step on screen (undefined on the review page).

###### Returns

[`WizardStep`](#wizardstep) \| `undefined`

##### stepForm()

> **stepForm**(`step`, `currentValues`): [`FormConfig`](form.md#formconfig)

The form config for a step, prefilled with the answers so far. `currentValues` reads what's
in the open form, so Back can keep it.

###### Parameters

###### step

[`WizardStep`](#wizardstep)

###### currentValues

() => [`Values`](form.md#values-1)

###### Returns

[`FormConfig`](form.md#formconfig)

##### steps()

> **steps**(): [`WizardStep`](#wizardstep)[]

Steps that apply to the answers so far.

###### Returns

[`WizardStep`](#wizardstep)[]

##### submit()

> **submit**(): `Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

Final submit, from the review page (or the last step when review is off).

###### Returns

`Promise`\<`void` \| [`SubmitResult`](form.md#submitresult)\>

##### subscribe()

> **subscribe**(`listener`): () => `void`

###### Parameters

###### listener

(`state`) => `void`

###### Returns

() => `void`

***

### WizardEventDetail

#### Properties

##### state

> **state**: [`WizardState`](#wizardstate)

***

### WizardLabels

#### Properties

##### back

> **back**: `string`

##### change

> **change**: `string`

##### continue

> **continue**: `string`

##### done

> **done**: `string`

##### no

> **no**: `string`

##### notGiven

> **notGiven**: `string`

##### progress

> **progress**: (`step`, `total`) => `string`

###### Parameters

###### step

`number`

###### total

`number`

###### Returns

`string`

##### review

> **review**: `string`

##### steps

> **steps**: `string`

Names the ordered list of steps.

##### submit

> **submit**: `string`

##### submitting

> **submitting**: `string`

##### yes

> **yes**: `string`

***

### WizardRenderer

#### Methods

##### mount()

> **mount**(`host`, `wizard`): () => `void`

###### Parameters

###### host

`HTMLElement`

###### wizard

[`WizardController`](#wizardcontroller)

###### Returns

() => `void`

***

### WizardState

#### Properties

##### at

> **at**: `string`

The step on screen, or "review".

##### completed

> **completed**: `string`[]

Steps whose Continue has passed.

##### focusField?

> `optional` **focusField?**: `string`

Field to focus when a step opens (from a review Change button or a submit error).

##### pending?

> `optional` **pending?**: `object`

Errors to show on the step that's opening (from the final submit).

###### errors

> **errors**: `Record`\<`string`, `string`\>

###### formError?

> `optional` **formError?**: `string`

##### returning

> **returning**: `boolean`

Came from the review to change something: Continue goes back there.

##### reviewError?

> `optional` **reviewError?**: `string`

A submit error that belongs to no step, shown on the review page.

##### status

> **status**: [`WizardStatus`](#wizardstatus)

##### unsaved

> **unsaved**: `boolean`

An answer, on any step, differs from its initial value or from what was last submitted. False
while onSubmit runs, so the app can navigate there; true again if it fails.

##### values

> **values**: [`Values`](form.md#values-1)

Answers so far, keyed by field name.

***

### WizardStep

#### Properties

##### description?

> `optional` **description?**: `string`

A sentence under the step's heading.

##### fields

> **fields**: ([`FieldSpec`](form.md#fieldspec) \| [`FieldGroup`](form.md#fieldgroup))[]

##### id

> **id**: `string`

Unique, used in events and to jump back from the review.

##### showWhen?

> `optional` **showWhen?**: (`values`) => `boolean`

Skip this step unless this returns true for the answers so far.

###### Parameters

###### values

[`Values`](form.md#values-1)

###### Returns

`boolean`

##### title

> **title**: `string`

## Type Aliases

### WizardStatus

> **WizardStatus** = `"idle"` \| `"submitting"` \| `"success"` \| `"error"`

## Variables

### htmlRenderer

> `const` **htmlRenderer**: [`WizardRenderer`](#wizardrenderer)

A list of the steps (the current one has aria-current="step", finished ones say "(done)"), a
heading that carries "Step 2 of 4" and takes focus on every step change, and the step's form
(the form trope, with its error summary). The review page lists the answers in a <dl>, each
with a Change button whose accessible name says what it changes. Unstyled except trope-wizard*.

## Functions

### createWizardController()

> **createWizardController**(`config`): [`WizardController`](#wizardcontroller)

#### Parameters

##### config

[`WizardConfig`](#wizardconfig)

#### Returns

[`WizardController`](#wizardcontroller)

***

### createWizardTool()

> **createWizardTool**(`config`): [`FormTool`](form.md#formtool)

The whole wizard as one tool an agent can call: `submit_<name>`, with every step's fields
(steps with `showWhen` become conditional groups). It runs the same field checks, schema and
onSubmit as finishing the wizard; an agent doesn't need the steps.

#### Parameters

##### config

[`WizardConfig`](#wizardconfig)

#### Returns

[`FormTool`](form.md#formtool)

***

### defineWizard()

> **defineWizard**(`config`): [`WizardConfig`](#wizardconfig)

#### Parameters

##### config

[`WizardConfig`](#wizardconfig)

#### Returns

[`WizardConfig`](#wizardconfig)

***

### defineWizardElement()

> **defineWizardElement**(`tagName?`): `void`

#### Parameters

##### tagName?

`string` = `"trope-wizard"`

#### Returns

`void`

***

### resolveWizardLabels()

> **resolveWizardLabels**(`config`): [`WizardLabels`](#wizardlabels)

#### Parameters

##### config

[`WizardConfig`](#wizardconfig)

#### Returns

[`WizardLabels`](#wizardlabels)

## References

### FieldGroup

Re-exports [FieldGroup](form.md#fieldgroup)

***

### FieldSpec

Re-exports [FieldSpec](form.md#fieldspec)

***

### SubmitResult

Re-exports [SubmitResult](form.md#submitresult)

***

### Values

Re-exports [Values](form.md#values-1)
