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
    { id: "pilot", title: "About you", fields: [{ kind: "text", name: "callsign", label: "Call sign", required: true }] },
    { id: "craft", title: "Your craft", fields: [{ kind: "radio", name: "faction", label: "Faction", required: true, options: ["Rebel", "Scum"] }] },
    {
      id: "astromech",
      title: "Your astromech",
      showWhen: (answers) => answers.faction === "Rebel",
      fields: [{ kind: "text", name: "droid", label: "Droid designation" }],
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
| `steps` | `{ id, title, description?, fields, showWhen? }[]`. `fields` are [form fields](form.md#fields). |
| `review` | End with "Check your answers". Default `true`. With `false`, the last step's button submits. |
| `onSubmit` | Called once, at the end, with the answers from the steps that were shown. Return `{ error, fieldErrors }` to send the person back. |
| `schema` | Any [Standard Schema](https://standardschema.dev), over every answer, at the final submit. |
| `initialValues`, `mark`, `messages` | As for [form](form.md). |
| `onExit` | `(unsaved) => void`. Adds a Back button on the first step that calls this (leave the wizard). |
| `onUnsaved` | `(unsaved) => void`. Called when the element's `unsaved` changes. See [Unsaved changes](navigation.md#unsaved-changes). |
| `labels` | Continue, Back, Submit, Change, "Step 2 of 4", "Check your answers", and so on. |

Field names must be unique across all steps.

## How it behaves

- **Continue** checks only the current step. **Back** keeps what's typed, without checking it.
- **Conditional steps** (`showWhen`) appear and disappear with the answers. The step count
  follows the saved answers, so a step an answer reveals shows up once Continue saves that
  answer.
- **Check your answers** lists every answer by its label (choices show their labels, checkboxes
  Yes/No, empty ones "Not given"). Each has a **Change** button; after changing, Continue (labelled
  "Check your answers") goes straight back to the review, unless the change revealed a step that
  hasn't been filled in.
- **Submit errors** go where they belong: the wizard opens the step holding the first field with
  an error and shows that step's errors in its summary. Errors that belong to no step show on the
  review page.
- No URL state, so the browser's back button leaves the page rather than going back a step.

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
become optional, and a call goes through the same field checks, schema and `onSubmit`.

## Reference

[reference/wizard](reference/wizard.md).
