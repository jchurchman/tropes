import {
  isGroup,
  normalizeOptions,
  type FieldGroup,
  type FieldSpec,
  type FormConfig,
  type FormMessages,
  type SubmitResult,
  type Values,
} from "../form/config";
import { flattenFields } from "../form/core";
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
}

export interface WizardLabels {
  continue: string;
  back: string;
  submit: string;
  submitting: string;
  review: string;
  change: string;
  yes: string;
  no: string;
  notGiven: string;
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
  initialValues?: Values;
  /** Any Standard Schema, run over every answer at the final submit. */
  schema?: StandardSchemaV1;
  /** Called once, at the end, with every answer from the steps that were shown. */
  onSubmit: (values: Values) => void | SubmitResult | Promise<void | SubmitResult>;
  /** Adds a Back button on the first step that calls this (e.g. leave the wizard). `unsaved` says whether there are changes. */
  onExit?: (unsaved: boolean) => void;
  /** Called when the element's `unsaved` changes, e.g. to add or remove a `beforeunload` listener. */
  onUnsaved?: (unsaved: boolean) => void;
  mark?: FormConfig["mark"];
  labels?: Partial<WizardLabels>;
  messages?: Partial<FormMessages>;
}

export function defineWizard(config: WizardConfig): WizardConfig {
  return config;
}

export function resolveWizardLabels(config: WizardConfig): WizardLabels {
  return {
    continue: "Continue",
    back: "Back",
    submit: "Submit",
    submitting: "Submitting…",
    review: "Check your answers",
    change: "Change",
    yes: "Yes",
    no: "No",
    notGiven: "Not given",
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
  /** Came from the review to change something: Continue goes back there. */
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
  /** Leave the step (keeping what was typed, unchecked) for the previous one. */
  back(values: Values): void;
  /** From the review page: change a field's answer. */
  change(field: string): void;
  /** Final submit, from the review page (or the last step when review is off). */
  submit(): Promise<SubmitResult | void>;
  /** The answers to show for a step on the review page. */
  answers(step: WizardStep): { name: string; label: string; text: string }[];
  subscribe(listener: (state: WizardState) => void): () => void;
}

const specsOf = (step: WizardStep): FieldSpec[] => step.fields.flatMap((f) => (isGroup(f) ? f.fields : [f]));

export function createWizardController(config: WizardConfig): WizardController {
  if (!config.steps.length) throw new Error("tropes/wizard: needs at least one step");
  const labels = resolveWizardLabels(config);
  const review = config.review ?? true;
  const listeners = new Set<(state: WizardState) => void>();
  // Validates names across all steps at once (duplicates would overwrite each other's answers).
  flattenFields({ name: config.name, fields: config.steps.flatMap((s) => s.fields), onSubmit: () => {} });

  let state: WizardState = {
    values: { ...config.initialValues },
    at: config.steps[0]!.id,
    completed: [],
    returning: false,
    status: "idle",
    unsaved: false,
  };
  let draft: Values = {};
  // What `unsaved` compares with.
  let saved = state.values;
  let saving = false;

  /** Whether an answer that applies, given `values`, isn't as it was saved. */
  function isUnsaved(values: Values): boolean {
    const shown = (part: { showWhen?: (values: Values) => boolean }) => part.showWhen?.(values) ?? true;
    const specs = config.steps
      .filter(shown)
      .flatMap((step) => step.fields.filter(shown))
      .flatMap((f) => (isGroup(f) ? f.fields.filter(shown) : [f]));
    return !saving && specs.some(({ name }) => !sameValue(values[name], saved[name]));
  }

  function update(patch: Partial<WizardState>) {
    if (patch.at !== undefined && patch.at !== state.at) draft = {};
    state = { ...state, ...patch };
    state.unsaved = isUnsaved({ ...state.values, ...draft });
    for (const listener of listeners) listener(state);
  }

  const steps = () => config.steps.filter((s) => s.showWhen?.(state.values) ?? true);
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
    const list = steps();
    const merged = { ...state.values, ...values };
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

  function display(spec: FieldSpec, value: unknown): string {
    if (spec.kind === "checkbox") return value ? labels.yes : labels.no;
    if (value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length)) return labels.notGiven;
    if ("options" in spec && Array.isArray(spec.options)) {
      const options = normalizeOptions(spec.options);
      const label = (v: unknown) => options.find((o) => o.value === String(v))?.label ?? String(v);
      return Array.isArray(value) ? value.map(label).join(", ") : label(value);
    }
    return Array.isArray(value) ? value.join(", ") : String(value);
  }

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
      return {
        name: `${config.name}_${step.id}`,
        title: step.title,
        fields: step.fields,
        initialValues: state.values,
        mark: config.mark,
        messages: config.messages,
        labels: {
          submit: state.returning && review ? labels.review : finish ? labels.submit : labels.continue,
          submitting: labels.submitting,
          cancel: labels.back,
        },
        onSubmit: async (values) => {
          update({ values: { ...state.values, ...values } });
          if (!finish) return advance(step.id);
          const result = await submit();
          // On a one-page finish, errors for this step show in its own form.
          return result && result.fieldErrors && stepOf(Object.keys(result.fieldErrors)[0] ?? "") === step ? result : undefined;
        },
        // Back is the form's secondary button; the first step only has one if the wizard can be left.
        onCancel: first && !config.onExit ? undefined : () => back(currentValues()),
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
      return specsOf(step).map((spec) => ({ name: spec.name, label: spec.label, text: display(spec, state.values[spec.name]) }));
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
