import { createFormTool, type FormTool } from "../form/agent";
import type { FieldGroup } from "../form/config";
import type { WizardConfig } from "./core";

export {
  createWizardController,
  defineWizard,
  resolveWizardLabels,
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
    fields: config.steps.map((step): FieldGroup => ({ group: step.title, fields: step.fields.flatMap((f) => ("group" in f ? f.fields : [f])), showWhen: step.showWhen })),
    schema: config.schema,
    messages: config.messages,
    onSubmit: config.onSubmit,
  });
}
