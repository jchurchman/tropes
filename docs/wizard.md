# Wizard

`tropes/wizard` · `<trope-wizard>`

A form split into steps, with a "Check your answers" page at the end. Each step is a
[form](form.md), so it has the form's validation, error summary, keyboard behavior and
accessibility.

**Use it** when one long form would be overwhelming, or when later questions depend on earlier
answers (sign-ups, applications, checkouts).
**Use a single [form](form.md)** when it fits on a screen; steps add clicks.

## Quick start

```ts
import { defineWizard, defineWizardElement } from "tropes/wizard";

defineWizardElement(); // registers <trope-wizard>

document.querySelector("trope-wizard").config = defineWizard({
  name: "join_squadron",
  title: "Join the squadron",
  steps: [
    { id: "pilot", title: "About you", fields: [{ type: "text", name: "callsign", label: "Call sign", required: true }] },
    { id: "craft", title: "Your craft", fields: [{ type: "radio", name: "faction", label: "Faction", required: true, options: ["Rebel", "Scum"] }] },
    {
      id: "astromech",
      title: "Your astromech",
      showWhen: (answers) => answers.faction === "Rebel",
      fields: [{ type: "text", name: "droid", label: "Droid designation" }],
    },
  ],
  onSubmit: async (answers) => {
    const res = await fetch("/api/pilots", { method: "POST", body: JSON.stringify(answers) });
    if (res.status === 409) return { fieldErrors: { callsign: "That call sign is taken." } };
  },
});
```

## Options

| Option | |
|---|---|
| `name` | Machine name; the agent tool is `submit_<name>`. |
| `title` | Accessible name for the whole wizard. |
| `steps` | `{ id, title, description?, fields, showWhen?, defaults? }[]`. `fields` are [form fields](form.md#fields); for `defaults`, see [Defaults from earlier answers](#defaults-from-earlier-answers). |
| `review` | End with "Check your answers". Default `true`. With `false`, the last step's button submits. |
| `format` | `{ fieldName: (value, answers) => text }`. How answers read on the review page. See [Check your answers](#check-your-answers). |
| `onSubmit` | Called once, at the end, with the answers from the steps that were shown. Return `{ error, fieldErrors }` to send the person back. |
| `schema` | Any [Standard Schema](https://standardschema.dev), over every answer, at the final submit. |
| `initialValues`, `mark`, `messages` | As for [form](form.md). |
| `onExit` | `(unsaved) => void`. Adds a Cancel button on the first step that calls this (leave the wizard). |
| `onUnsaved` | `(unsaved) => void`. Called when the element's `unsaved` changes. See [Unsaved changes](navigation.md#unsaved-changes). |
| `labels` | Continue, Back, Cancel on the first step (`exit`), Submit, Change, "Step 2 of 4", "Check your answers", and so on. |

Field names must be unique across all steps.

In TypeScript, `defineWizard` types `onSubmit`'s answers from the steps' fields, as
[`defineForm`](form.md#fields) does. Answers from a step with a `showWhen` are optional. Put `steps`
before `format` and `onSubmit`. [Typos](form.md#fields) are caught as they are in a form.

## How it behaves

- **Continue** checks only the current step. **Back** keeps what's typed, without checking it.
- **Conditional steps** (`showWhen`) appear and disappear with the answers. The step count
  follows the saved answers, so a step an answer reveals shows up once Continue saves that
  answer.
- **Conditional fields** can depend on any step's answers: a field's `showWhen` and `validate` get those from
  the other steps too.
- **Change**, on the review page, opens that answer's step. Continue (labelled "Check your
  answers") then goes straight back to the review, and so does Back, without the change. If the
  change revealed a step that hasn't been filled in, that step comes first.
- **Hidden fields' answers are dropped.** If a phone number was given and its field is then hidden,
  Continue removes it from the review and from `onSubmit`.
- **Submit errors** go where they belong: the wizard opens the step holding the first field with
  an error and shows that step's errors in its summary. Errors that belong to no step show on the
  review page.
- No URL state, so the browser's back button leaves the page rather than going back a step.

## Check your answers

The review lists every answer by its field's label, each with a Change button:

| Field | Reads as |
|---|---|
| choices | their labels |
| checkbox | Yes or No |
| date, time, date and time | the reader's own format: "Dec 20, 2026", "9:30 AM" |
| number | the reader's own format, unrounded, with the decimals of the field's `step` (`0.001` gives "1.060") |
| password | dots, and "Hidden" to screen readers |
| anything empty | "Not given" |

Use `format` for the rest, such as units, or years, which would otherwise read "2,026":

```ts
format: { year: (v) => String(v), size: (v) => `${v} gallons` }
```

It isn't called for empty answers.

## Defaults from earlier answers

A step can suggest values based on what's been answered:

```ts
{
  id: "recipe",
  title: "Recipe",
  fields: [{ type: "number", name: "gravity", label: "Original gravity", step: 0.001 }],
  defaults: (answers) => ({ gravity: STYLES[answers.style]?.gravity }),
}
```

- It runs each time the step opens, and fills only fields without an answer. `initialValues` count
  as answers, so a restored draft is never overwritten.
- Go Back without touching a suggestion, and it's worked out again next time.
- After Continue it's the person's answer, and stays even if the earlier answers change.
- Suggestions alone don't make the wizard `unsaved`.

## Accessibility

Everything the [form guarantees](form.md#accessibility) on each step, plus:

- **Focus on every page change** goes to the step's heading, which reads "Step 2 of 4, Your
  craft". After a Change button it goes to that field instead; after a submit error, to the
  error summary.
- **A list of the steps** (`<ol aria-label="Steps">`): the current one has
  `aria-current="step"`, finished ones end with a visually hidden "(done)".
- **Change buttons say what they change**: "Change" is visible, and the field's label follows
  in visually hidden text, so a screen reader's button list reads "Change Email", not five
  "Change"s.

## Events

| Event | When |
|---|---|
| `trope-wizard:step` | another step, or the review, opens |
| `trope-wizard:success` | `onSubmit` finished without errors |
| `trope-wizard:error` | the final submit returned errors or threw |

`event.detail.state` holds the answers, the current step, and which steps are done.

## Styling hooks

| Selector | What |
|---|---|
| `.trope-wizard` | the root (a `<section>` named by `title`) |
| `.trope-wizard__steps`, `__step`, `[aria-current="step"]`, `[data-done]` | the step list |
| `.trope-wizard__heading`, `__progress` | the heading and its "Step 2 of 4" |
| `.trope-wizard__description` | a step's description |
| `.trope-wizard__form` | holds the step's `.trope-form` ([form hooks](form.md#styling-hooks)) |
| `.trope-wizard__answers`, `__answer`, `__change` | the review list, each answer, its Change button |
| `.trope-wizard__actions`, `__submit`, `__back`, `__error` | the review's buttons and submit error |

## Agent surface

```ts
import { createWizardTool } from "tropes/wizard";
const { tool, call } = createWizardTool(config); // submit_join_squadron
```

An agent doesn't need steps: the whole wizard is one tool with every field. Conditional steps
become optional, and a call goes through the same field checks, schema and `onSubmit`. Agents don't get
a step's `defaults`: what they leave out stays out.

## Reference

[reference/wizard](reference/wizard.md).
