import { createFormController, type FormController } from "../form/core";
import { htmlRenderer as formRenderer } from "../form/html-renderer";
import { el, hiddenText } from "../shared/dom";
import type { WizardController, WizardState } from "./core";

export interface WizardRenderer {
  mount(host: HTMLElement, wizard: WizardController): () => void;
}

function unspoken(text: string): HTMLElement {
  const node = el("span", {}, text);
  node.setAttribute("aria-hidden", "true");
  return node;
}

/**
 * A list of the steps (the current one has aria-current="step", finished ones say "(done)"), a
 * heading that carries "Step 2 of 4" and takes focus on every step change, and the step's form
 * (the form trope, with its error summary). The review page lists the answers in a <dl>, each
 * with a Change button whose accessible name says what it changes. Unstyled except trope-wizard*.
 */
export const htmlRenderer: WizardRenderer = {
  mount(host, wizard) {
    const { labels, config } = wizard;
    const root = el("section", { className: "trope-wizard" });
    root.setAttribute("aria-label", config.title);
    const stepList = el("ol", { className: "trope-wizard__steps" });
    stepList.setAttribute("aria-label", labels.steps);
    const body = el("div", { className: "trope-wizard__body" });
    root.append(stepList, body);

    let form: FormController | undefined;
    let unmountForm: (() => void) | undefined;
    let shownKey = "";
    let first = true;

    function drawSteps(state: WizardState) {
      stepList.replaceChildren(
        ...wizard.steps().map((step) => {
          const li = el("li", { className: "trope-wizard__step" }, step.title);
          if (step.id === state.at) li.setAttribute("aria-current", "step");
          if (state.completed.includes(step.id) && step.id !== state.at) {
            li.dataset.done = "";
            li.append(" ", hiddenText(labels.done));
          }
          return li;
        }),
      );
    }

    function heading(title: string, state: WizardState) {
      const list = wizard.steps();
      const index = list.findIndex((s) => s.id === state.at);
      const h = el("h2", { className: "trope-wizard__heading", tabIndex: -1 });
      if (index >= 0) h.append(el("span", { className: "trope-wizard__progress" }, labels.progress(index + 1, list.length)), " ");
      h.append(title);
      return h;
    }

    function drawStep(state: WizardState) {
      const step = wizard.step()!;
      const h = heading(step.title, state);
      const parts: Node[] = [h];
      if (step.description) parts.push(el("p", { className: "trope-wizard__description" }, step.description));
      const formHost = el("div", { className: "trope-wizard__form" });
      parts.push(formHost);
      body.replaceChildren(...parts);

      form = createFormController(wizard.stepForm(step, () => form?.output() ?? {}));
      const unmount = formRenderer.mount(formHost, form);
      const unsubscribe = form.subscribe(({ values }) => wizard.setDraft(values));
      unmountForm = () => {
        unsubscribe();
        unmount();
      };
      if (state.pending) {
        form.showErrors(state.pending.errors, state.pending.formError); // focuses the error summary
      } else if (!first) {
        const field = state.focusField
          ? formHost.querySelector<HTMLElement>(`[name="${CSS.escape(state.focusField)}"]`)
          : null;
        (field ?? h).focus();
      }
    }

    function drawReview(state: WizardState) {
      const h = heading(labels.review, state);
      const parts: Node[] = [h];
      if (state.reviewError) {
        const error = el("p", { className: "trope-wizard__error" }, state.reviewError);
        error.setAttribute("role", "alert");
        parts.push(error);
      }
      for (const step of wizard.steps()) {
        const dl = el("dl", { className: "trope-wizard__answers" });
        for (const answer of wizard.answers(step)) {
          const change = el("button", { type: "button", className: "trope-wizard__change" }, labels.change, hiddenText(` ${answer.label}`));
          change.addEventListener("click", () => wizard.change(answer.name));
          dl.append(
            el(
              "div",
              { className: "trope-wizard__answer" },
              el("dt", {}, answer.label),
              el("dd", {}, ...(answer.spoken ? [unspoken(answer.text), hiddenText(answer.spoken)] : [answer.text])),
              el("dd", { className: "trope-wizard__answer-action" }, change),
            ),
          );
        }
        parts.push(el("h3", { className: "trope-wizard__review-step" }, step.title), dl);
      }
      const back = el("button", { type: "button", className: "trope-wizard__back" }, labels.back);
      back.addEventListener("click", () => wizard.back({}));
      const submit = el("button", { type: "button", className: "trope-wizard__submit" }, state.status === "submitting" ? labels.submitting : labels.submit);
      submit.addEventListener("click", () => void wizard.submit());
      parts.push(el("div", { className: "trope-wizard__actions" }, submit, back));
      body.replaceChildren(...parts);
      root.setAttribute("aria-busy", String(state.status === "submitting"));
      if (!first && !state.reviewError) h.focus();
      else if (state.reviewError) submit.focus();
    }

    function sync() {
      const state = wizard.getState();
      drawSteps(state);
      // Rebuild only when the page changes, so an open step form keeps what's typed.
      const key = [state.at, state.pending ? "pending" : "", state.focusField ?? "", state.reviewError ?? "", state.at === "review" ? state.status : ""].join("|");
      if (key === shownKey) return;
      shownKey = key;
      unmountForm?.();
      unmountForm = undefined;
      form = undefined;
      if (state.at === "review") drawReview(state);
      else drawStep(state);
      first = false;
    }

    const unsubscribe = wizard.subscribe(sync);
    host.append(root);
    sync();

    return () => {
      unsubscribe();
      unmountForm?.();
      root.remove();
    };
  },
};
