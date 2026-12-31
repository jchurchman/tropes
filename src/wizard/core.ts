import {
  isGroup,
  normalizeOptions,
  type FieldGroup,
  type FieldSpec,
  type FormConfig,
  type FormMessages,
  type SubmitResult,
  type SubmitResultFor,
  type Values,
} from "../form/config";
import { emptyValue, flattenFields, withNumbers } from "../form/core";
import { createReader } from "../form/options";
import type { Fields, KnownOptions, StepFieldNames, StepValues } from "../form/values";
import { formatDate, formatNumber, formatTime } from "../shared/format";
import { sameValue } from "../shared/unsaved";
import { firstPathKey, type StandardSchemaV1 } from "../schema/standard-schema";

export interface WizardStep {
  /** Unique, used in events and to jump back from the review. */
  id: string;
  title: string;
  /** A sentence under the step's heading. */
  description?: string;
  fields: (FieldSpec | FieldGroup)[];
  /** Skip this step unless this returns true for the answers so far. */
  showWhen?: (values: Values) => boolean;
  /**
   * Suggested values for this step's fields, from the answers so far. Worked out each time the step
   * opens, for fields that have no answer yet (`initialValues` count as answers). A suggestion
   * becomes an answer when the person continues with it.
   */
  defaults?: (values: Values) => Values;
}

export interface WizardLabels {
  continue: string;
  back: string;
  /** The first step's button that leaves the wizard, shown when there's an `onExit`. */
  exit: string;
  submit: string;
  submitting: string;
  review: string;
  change: string;
  yes: string;
  no: string;
  notGiven: string;
  /** Read out for a password on the review page, which shows dots. */
  secret: string;
  progress: (step: number, total: number) => string;
  /** Names the ordered list of steps. */
  steps: string;
  done: string;
}

export interface WizardConfig {
  /** Short machine name, e.g. "onboarding". Names the agent tool: submit_onboarding. */
  name: string;
  /** Accessible name for the whole wizard. */
  title: string;
  /** What finishing it does, for agents. */
  description?: string;
  steps: WizardStep[];
  /** End with a "Check your answers" page before submitting. Default true. */
  review?: boolean;
  /**
   * How answers read on the review page, by field name, e.g. `{ size: (v) => `${v} gallons` }`. For
   * those left out, tropes formats dates, numbers and choices. Not called for empty answers.
   */
  format?: Record<string, (value: unknown, values: Values) => string>;
  initialValues?: Values;
  /** Any Standard Schema, run over every answer at the final submit. */
  schema?: StandardSchemaV1;
  /** Called once, at the end, with every answer from the steps that were shown. */
  onSubmit: (values: Values) => void | SubmitResult | Promise<void | SubmitResult>;
  /** Adds a Cancel button on the first step that calls this, to leave the wizard. `unsaved` says whether there are changes. */
  onExit?: (unsaved: boolean) => void;
  /** Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener. */
  onUnsaved?: (unsaved: boolean) => void;
  mark?: FormConfig["mark"];
  labels?: Partial<WizardLabels>;
  messages?: Partial<FormMessages>;
}

type Steps = readonly (Omit<WizardStep, "fields"> & { fields: Fields })[];

type KnownSteps<S> = {
  [I in keyof S]: S[I] extends { fields: infer F }
    ? { [K in keyof S[I]]: K extends "fields" ? KnownOptions<F> : K extends keyof WizardStep ? S[I][K] : never }
    : S[I];
};

/**
 * A wizard config whose `onSubmit` knows its values from the steps' fields, and where a misspelled option
 * or field name is a type error. Put `steps` before `format` and `onSubmit`.
 */
export function defineWizard<const S extends Steps>(
  config: Omit<WizardConfig, "steps" | "format" | "initialValues" | "onSubmit"> & {
    steps: S & KnownSteps<S>;
    format?: { [K in NoInfer<StepFieldNames<S>>]?: (value: unknown, values: Values) => string };
    initialValues?: { [K in NoInfer<StepFieldNames<S>>]?: unknown };
    onSubmit: (values: StepValues<S>) => void | SubmitResultFor<StepFieldNames<S>> | Promise<void | SubmitResultFor<StepFieldNames<S>>>;
  },
): WizardConfig {
  return config as unknown as WizardConfig;
}

export function resolveWizardLabels(config: WizardConfig): WizardLabels {
  return {
    continue: "Continue",
    back: "Back",
    exit: "Cancel",
    submit: "Submit",
    submitting: "Submitting…",
    review: "Check your answers",
    change: "Change",
    yes: "Yes",
    no: "No",
    notGiven: "Not given",
    secret: "Hidden",
    progress: (step, total) => `Step ${step} of ${total}`,
    steps: "Steps",
    done: "(done)",
    ...config.labels,
  };
}

export type WizardStatus = "idle" | "submitting" | "success" | "error";

export interface WizardState {
  /** Answers so far, keyed by field name. */
  values: Values;
  /** The step on screen, or "review". */
  at: string;
  /** Steps whose Continue has passed. */
  completed: string[];
  /** Came from the review to change something: Continue goes back there, and Back does without the change. */
  returning: boolean;
  /** Field to focus when a step opens (from a review Change button or a submit error). */
  focusField?: string;
  /** Errors to show on the step that's opening (from the final submit). */
  pending?: { errors: Record<string, string>; formError?: string };
  status: WizardStatus;
  /** A submit error that belongs to no step, shown on the review page. */
  reviewError?: string;
  /**
   * An answer, on any step, differs from its initial value or from what was last submitted. False
   * while onSubmit runs, so the app can navigate there; true again if it fails.
   */
  unsaved: boolean;
}

export interface WizardAnswer {
  name: string;
  label: string;
  text: string;
  /** What a screen reader should say instead, when `text` is only dots. */
  spoken?: string;
}

export interface WizardController {
  readonly config: WizardConfig;
  readonly labels: WizardLabels;
  getState(): WizardState;
  /** Steps that apply to the answers so far. */
  steps(): WizardStep[];
  /** The step on screen (undefined on the review page). */
  step(): WizardStep | undefined;
  /**
   * The form config for a step, prefilled with the answers so far. `currentValues` reads what's
   * in the open form, so Back can keep it.
   */
  stepForm(step: WizardStep, currentValues: () => Values): FormConfig;
  /** What's in the open step's form so far. Call it on every change to the form, so `unsaved` counts it. */
  setDraft(values: Values): void;
  /**
   * Leave the step for the previous one, keeping what was typed, unchecked. After `change`, go back
   * to the review instead, without what was typed.
   */
  back(values: Values): void;
  /** From the review page: change a field's answer. */
  change(field: string): void;
  /** Final submit, from the review page (or the last step when review is off). */
  submit(): Promise<SubmitResult | void>;
  /** The answers to show for a step on the review page, without fields that were hidden. */
  answers(step: WizardStep): WizardAnswer[];
  subscribe(listener: (state: WizardState) => void): () => void;
}

/** Only the values that are set. */
const given = (values: Values = {}): Values => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));

const STEP: Record<keyof WizardStep, true> = { id: true, title: true, description: true, fields: true, showWhen: true, defaults: true };

const specsOf = (step: WizardStep): FieldSpec[] => step.fields.flatMap((f) => (isGroup(f) ? f.fields : [f]));

export function createWizardController(config: WizardConfig): WizardController {
  if (!config.steps.length) throw new Error("tropes/wizard: needs at least one step");
  const labels = resolveWizardLabels(config);
  const review = config.review ?? true;
  const listeners = new Set<(state: WizardState) => void>();
  // Validates names across all steps at once (duplicates would overwrite each other's answers).
  flattenFields({ name: config.name, fields: config.steps.flatMap((s) => s.fields), onSubmit: () => {} });
  const names = new Set(config.steps.flatMap(specsOf).map((spec) => spec.name));
  for (const name of Object.keys(config.format ?? {})) {
    if (!names.has(name)) throw new Error(`tropes/wizard: format has "${name}", which isn't one of the fields`);
  }

  for (const step of config.steps) {
    const unknown = Object.keys(step).find((key) => !Object.hasOwn(STEP, key));
    if (unknown) throw new Error(`tropes/wizard: step "${step.id}" has an unknown option "${unknown}"`);
  }

  const allSpecs = config.steps.flatMap(specsOf);
  const reader = createReader("wizard", names);
  const shows = (part: { showWhen?: (values: Values) => boolean }, values: Values) => part.showWhen?.(reader.values(withNumbers(allSpecs, values))) ?? true;

  let state: WizardState = {
    values: given(withNumbers(allSpecs, given(config.initialValues))),
    at: config.steps[0]!.id,
    completed: [],
    returning: false,
    status: "idle",
    unsaved: false,
  };
  let draft: Values = {};
  // The open step's defaults, until they're continued with.
  let suggested: Values = {};
  // What `unsaved` compares with.
  let saved = state.values;
  let saving = false;

  /** Whether an answer that applies, given `values`, isn't as it was saved. */
  function isUnsaved(current: Values): boolean {
    const values = withNumbers(allSpecs, current);
    const shown = (part: { showWhen?: (values: Values) => boolean }) => shows(part, values);
    const specs = config.steps
      .filter(shown)
      .flatMap((step) => step.fields.filter(shown))
      .flatMap((f) => (isGroup(f) ? f.fields.filter(shown) : [f]));
    return !saving && specs.some(({ name }) => {
      const untouched = name in suggested && sameValue(values[name], suggested[name]);
      return !untouched && !sameValue(values[name], saved[name]);
    });
  }

  function update(patch: Partial<WizardState>) {
    if (patch.at !== undefined && patch.at !== state.at) draft = suggested = {};
    state = { ...state, ...patch };
    state.unsaved = isUnsaved({ ...state.values, ...draft });
    for (const listener of listeners) listener(state);
  }

  const steps = () => config.steps.filter((s) => shows(s, state.values));
  /** Whether Back goes to the review: someone came from there, and nothing is left to fill in. */
  const reviewing = () => review && state.returning && steps().every((s) => state.completed.includes(s.id));
  const stepOf = (field: string) => steps().find((s) => specsOf(s).some((f) => f.name === field));

  /** Answers from the steps that apply: hidden steps' fields aren't submitted. */
  function finalValues(): Values {
    const out: Values = {};
    for (const step of steps()) for (const f of specsOf(step)) if (f.name in state.values) out[f.name] = state.values[f.name];
    return out;
  }

  function advance(from: string) {
    const list = steps();
    const completed = state.completed.includes(from) ? state.completed : [...state.completed, from];
    // After changing an answer from the review, go back to it, unless that answer revealed a step
    // nobody has filled in yet.
    const unfinished = list.find((s) => !completed.includes(s.id));
    if (state.returning && review && !unfinished) {
      update({ at: "review", completed, returning: false, focusField: undefined, pending: undefined });
      return;
    }
    const index = list.findIndex((s) => s.id === from);
    const next = list[index + 1];
    update({ at: next ? next.id : "review", completed, focusField: undefined, pending: undefined, returning: next ? state.returning : false });
  }

  function back(values: Values) {
    if (reviewing()) return update({ at: "review", returning: false, focusField: undefined, pending: undefined });
    const list = steps();
    // Fields left as they opened aren't answers, so the step's defaults can still fill them.
    const typed = Object.entries(values).filter(([name, value]) => name in state.values || !sameValue(value, suggested[name]));
    const merged = { ...state.values, ...Object.fromEntries(typed) };
    if (state.at === "review") {
      update({ values: merged, at: list[list.length - 1]!.id, returning: false, focusField: undefined, pending: undefined });
      return;
    }
    const index = list.findIndex((s) => s.id === state.at);
    if (index <= 0) return config.onExit?.(isUnsaved(merged));
    update({ values: merged, at: list[index - 1]!.id, returning: false, focusField: undefined, pending: undefined });
  }

  async function submit(): Promise<SubmitResult | void> {
    if (state.status === "submitting") return;
    const values = finalValues();
    update({ status: "submitting", reviewError: undefined });
    let result: SubmitResult | undefined;
    try {
      if (config.schema) {
        const checked = await config.schema["~standard"].validate(values);
        if (checked.issues?.length) {
          const fieldErrors: Record<string, string> = {};
          let error: string | undefined;
          for (const issue of checked.issues) {
            const key = String(firstPathKey(issue) ?? "");
            if (stepOf(key)) fieldErrors[key] ??= issue.message;
            else error ??= issue.message;
          }
          result = { fieldErrors, error };
        }
      }
      if (!result) {
        saving = true;
        update({});
        result = (await config.onSubmit(values)) ?? undefined;
      }
    } catch {
      result = { error: config.messages?.submitFailed ?? "Something went wrong. Please try again." };
    }
    saving = false;

    const fieldErrors = result?.fieldErrors ?? {};
    const first = steps().find((s) => specsOf(s).some((f) => fieldErrors[f.name]));
    if (first) {
      // Open the step holding the first error, with every error for that step showing.
      const mine = Object.fromEntries(Object.entries(fieldErrors).filter(([k]) => stepOf(k) === first));
      update({
        status: "error",
        at: first.id,
        returning: review,
        pending: { errors: mine, formError: result?.error },
        focusField: undefined,
      });
      return result ?? undefined;
    }
    if (result?.error) {
      update({ status: "error", reviewError: result.error });
      return result;
    }
    saved = { ...saved, ...values };
    update({ status: "success" });
  }

  function display(spec: FieldSpec, value: unknown): Pick<WizardAnswer, "text" | "spoken"> {
    const format = config.format?.[spec.name];
    if ((spec.type !== "checkbox" || spec.options) && (value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length))) {
      return { text: labels.notGiven };
    }
    if (format) return { text: format(value, reader.values({ ...state.values })) };
    if (spec.type === "password") return { text: "••••••••", spoken: labels.secret };
    return { text: read(spec, value) };
  }

  function read(spec: FieldSpec, value: unknown): string {
    if (spec.type === "checkbox" && !spec.options) return value ? labels.yes : labels.no;
    if (spec.type === "date") return formatDate(value) ?? String(value);
    if (spec.type === "time" || spec.type === "datetime-local") return formatTime(String(value)) ?? String(value);
    if (spec.type === "number" && !Number.isNaN(Number(value))) return formatNumber(Number(value), spec.step === "any" ? undefined : spec.step);
    if ("options" in spec && spec.options) {
      const options = normalizeOptions(spec.options);
      const label = (v: unknown) => options.find((o) => o.value === String(v))?.label ?? String(v);
      return Array.isArray(value) ? value.map(label).join(", ") : label(value);
    }
    return Array.isArray(value) ? value.join(", ") : String(value);
  }

  /**
   * A step's form only holds that step's fields, so its callbacks get the other steps' answers added,
   * as they do when an agent fills in the whole wizard at once.
   */
  function withAnswers<Part extends FieldSpec | FieldGroup>(part: Part): Part {
    const all = (values: Values) => reader.values({ ...state.values, ...values });
    const { showWhen } = part;
    const out: Part = { ...part };
    if (showWhen) out.showWhen = (values) => showWhen(all(values));
    if (isGroup(out)) out.fields = out.fields.map(withAnswers);
    else if (out.validate) {
      const { validate } = out;
      out.validate = (value, values) => validate(value, all(values));
    }
    return out;
  }

  const unanswered = Object.fromEntries(allSpecs.map((spec) => [spec.name, emptyValue(spec)]));
  for (const part of config.steps.flatMap((step) => [step, ...step.fields, ...specsOf(step)])) shows(part, { ...unanswered, ...state.values });
  reader.ready();

  return {
    config,
    labels,
    getState: () => state,
    steps,
    step: () => steps().find((s) => s.id === state.at),

    stepForm(step, currentValues) {
      const list = steps();
      const last = list[list.length - 1] === step;
      const first = list[0] === step;
      const finish = last && !review;
      suggested = {};
      if (step.defaults) {
        const own = new Set(specsOf(step).map((spec) => spec.name));
        for (const [name, value] of Object.entries(given(step.defaults(reader.values({ ...state.values }))))) {
          if (!own.has(name)) throw new Error(`tropes/wizard: step "${step.id}" has a default for "${name}", which isn't one of its fields`);
          if (!(name in state.values)) suggested[name] = value;
        }
      }
      // Disabled fields aren't answers, so they keep showing what the wizard started with.
      const locked = specsOf(step).filter((spec) => spec.disabled).map((spec) => [spec.name, config.initialValues?.[spec.name]]);
      return {
        name: `${config.name}_${step.id}`,
        title: step.title,
        fields: step.fields.map(withAnswers),
        initialValues: { ...Object.fromEntries(locked), ...suggested, ...state.values },
        mark: config.mark,
        messages: config.messages,
        labels: {
          submit: state.returning && review ? labels.review : finish ? labels.submit : labels.continue,
          submitting: labels.submitting,
          cancel: first && !reviewing() ? labels.exit : labels.back,
        },
        onSubmit: async (values) => {
          suggested = {};
          // The form leaves out its hidden fields, so an answer given before one was hidden goes too.
          const others = Object.entries(state.values).filter(([name]) => !specsOf(step).some((spec) => spec.name === name));
          update({ values: { ...Object.fromEntries(others), ...values } });
          if (!finish) return advance(step.id);
          const result = await submit();
          // On a one-page finish, errors for this step show in its own form.
          return result && result.fieldErrors && stepOf(Object.keys(result.fieldErrors)[0] ?? "") === step ? result : undefined;
        },
        // Back is the form's secondary button; the first step only has one if there's somewhere to go.
        onCancel: first && !config.onExit && !reviewing() ? undefined : () => back(currentValues()),
      };
    },

    setDraft(values) {
      draft = values;
      if (isUnsaved({ ...state.values, ...draft }) !== state.unsaved) update({});
    },

    back,

    change(field) {
      const step = stepOf(field);
      if (step) update({ at: step.id, returning: true, focusField: field, pending: undefined, reviewError: undefined });
    },

    submit,

    answers(step) {
      return specsOf(step)
        .filter((spec) => spec.name in state.values)
        .map((spec) => ({ name: spec.name, label: spec.label, ...display(spec, state.values[spec.name]) }));
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
