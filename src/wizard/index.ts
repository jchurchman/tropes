import { createFormTool, type FormTool } from "../form/agent";
import { isGroup, type FieldGroup, type FieldSpec } from "../form/config";
import type { WizardConfig, WizardStep } from "./core";

export {
  createWizardController,
  defineWizard,
  resolveWizardLabels,
  type WizardAnswer,
  type WizardConfig,
  type WizardController,
  type WizardLabels,
  type WizardState,
  type WizardStatus,
  type WizardStep,
} from "./core";
export { htmlRenderer, type WizardRenderer } from "./html-renderer";
export { TropeWizardElement, defineWizardElement, type WizardEventDetail } from "./element";
export type { FieldGroup, FieldSpec, SubmitResult, Values } from "../form/config";

/** A step's fields without its groups, each hidden whenever its group is. */
const ungrouped = (step: WizardStep): FieldSpec[] =>
  step.fields.flatMap((item) => {
    if (!isGroup(item)) return [item];
    const { showWhen } = item;
    if (!showWhen) return item.fields;
    return item.fields.map((field) => ({ ...field, showWhen: (values) => showWhen(values) && (field.showWhen?.(values) ?? true) }));
  });

/**
 * The whole wizard as one tool an agent can call: `submit_<name>`, with every step's fields
 * (steps with `showWhen` become conditional groups). It runs the same field checks, schema and
 * onSubmit as finishing the wizard; an agent doesn't need the steps.
 */
export function createWizardTool(config: WizardConfig): FormTool {
  return createFormTool({
    name: config.name,
    title: config.title,
    description: config.description,
    fields: config.steps.map((step): FieldGroup => ({ legend: step.title, fields: ungrouped(step), showWhen: step.showWhen })),
    schema: config.schema,
    messages: config.messages,
    onSubmit: config.onSubmit,
  });
}
