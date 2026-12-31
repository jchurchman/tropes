import { el } from "../shared/dom";
import { isCheckboxGroup, isGroup, normalizeOptions, type FieldGroup, type FieldSpec } from "./config";
import { isEditable, type FormController, type ResolvedField } from "./core";

export interface FormRenderer {
  mount(host: HTMLElement, controller: FormController): () => void;
}

let instanceCount = 0;

/** Attributes passed from the config to the control as they are. */
const ATTRIBUTES = ["autocomplete", "placeholder", "minlength", "maxlength", "inputmode", "spellcheck", "autocapitalize"] as const;
const PROPERTIES: Partial<Record<(typeof ATTRIBUTES)[number], string>> = { minlength: "minLength", maxlength: "maxLength", inputmode: "inputMode" };

function setAttributes(input: HTMLElement, spec: FieldSpec) {
  for (const attribute of ATTRIBUTES) {
    const value = (spec as unknown as Record<string, unknown>)[PROPERTIES[attribute] ?? attribute];
    if (value !== undefined) input.setAttribute(attribute, String(value));
  }
}

const visuallyHidden =
  "position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0";

interface Parts {
  field: ResolvedField;
  wrapper: HTMLElement;
  /** Where errors are announced from: the input, or the fieldset for radio/checkbox groups. */
  describes: HTMLElement;
  inputs: (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[];
  hintId?: string;
  error: HTMLElement;
  errorText: HTMLElement;
}

/**
 * Semantic HTML built for accessibility first:
 * - every control has a real <label>; radio and checkbox groups are a <fieldset> with a <legend>;
 * - hints and errors are tied to their control with aria-describedby, errors sit between the
 *   label and the control and start with a hidden "Error:";
 * - optional (or required) fields are marked in words, not just a symbol;
 * - a failed submit shows an error summary at the top and moves focus to it; each entry links to
 *   its field, and following the link focuses the field;
 * - no positive tabindex anywhere: tab order is reading order. The submit button is never
 *   disabled; a second submit while one is running is ignored.
 * Unstyled except for trope-form* class names.
 */
export const htmlRenderer: FormRenderer = {
  mount(host, controller) {
    const id = `trope-form-${++instanceCount}`;
    const { config, labels } = controller;
    const parts = new Map<string, Parts>();
    const groups: [FieldGroup, HTMLFieldSetElement][] = [];

    const form = el("form", { className: "trope-form", noValidate: true, method: "post" });
    form.dataset.form = config.name;
    if (config.title) form.setAttribute("aria-label", config.title);

    // --- error summary ---
    const summaryTitle = el("h2", { id: `${id}-summary-title`, className: "trope-form__summary-title" }, labels.summaryTitle);
    const summaryList = el("ul", { className: "trope-form__summary-list" });
    const summary = el("div", { className: "trope-form__summary", tabIndex: -1, hidden: true }, summaryTitle, summaryList);
    summary.setAttribute("aria-labelledby", summaryTitle.id);
    form.append(summary);

    const marker = (spec: FieldSpec) => {
      const wanted = (config.mark ?? "optional") === "optional" ? !spec.required : spec.required;
      if (!wanted || !isEditable(spec) || (spec.type === "checkbox" && !spec.options)) return [];
      const text = spec.required ? labels.required : labels.optional;
      return [" ", el("span", { className: "trope-form__marker" }, text)];
    };

    function errorBox(fieldId: string) {
      const prefix = el("span", {}, `${labels.errorPrefix} `);
      prefix.style.cssText = visuallyHidden;
      const errorText = el("span");
      const error = el("p", { id: `${fieldId}-error`, className: "trope-form__error", hidden: true }, prefix, errorText);
      return { error, errorText };
    }

    function hintFor(fieldId: string, hint?: string) {
      return hint ? el("p", { id: `${fieldId}-hint`, className: "trope-form__hint" }, hint) : undefined;
    }

    function renderField(field: ResolvedField): HTMLElement {
      const { spec } = field;
      const fieldId = `${id}-${spec.name}`;
      const hint = hintFor(fieldId, spec.hint);
      const { error, errorText } = errorBox(fieldId);
      const base = { field, error, errorText, hintId: hint?.id };

      if (spec.type === "radio" || isCheckboxGroup(spec)) {
        const { type } = spec;
        const choices = normalizeOptions(spec.options);
        const inputs = choices.map((option, i) => {
          const input = el("input", { type, id: `${fieldId}-${i}`, name: spec.name, value: option.value, disabled: !!option.disabled });
          input.addEventListener("change", () => {
            if (type === "radio") controller.setValue(spec.name, input.value);
            else controller.setValue(spec.name, inputs.filter((x) => x.checked).map((x) => x.value));
            controller.touch(spec.name);
          });
          return input;
        });
        const legend = el("legend", { className: "trope-form__legend" }, spec.label, ...marker(spec));
        const options = el(
          "div",
          { className: "trope-form__options" },
          ...inputs.map((input, i) =>
            el("div", { className: "trope-form__option" }, input, el("label", { htmlFor: input.id }, choices[i]!.label)),
          ),
        );
        const modifier = type === "radio" ? "radio" : "checkboxes";
        const fieldset = el("fieldset", { className: `trope-form__field trope-form__field--${modifier}`, disabled: !!spec.disabled }, legend);
        if (hint) fieldset.append(hint);
        fieldset.append(error, options);
        parts.set(spec.name, { ...base, wrapper: fieldset, describes: fieldset, inputs });
        return fieldset;
      }

      const wrapper = el("div", { className: `trope-form__field trope-form__field--${spec.type}` });
      let input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

      if (spec.type === "checkbox") {
        const box = el("input", { type: "checkbox", id: fieldId, name: spec.name, required: !!spec.required });
        box.addEventListener("change", () => {
          controller.setValue(spec.name, box.checked);
          controller.touch(spec.name);
        });
        input = box;
        wrapper.append(error, el("div", { className: "trope-form__option" }, box, el("label", { htmlFor: fieldId }, spec.label, ...marker(spec))));
        if (hint) wrapper.append(hint);
      } else {
        if (spec.type === "textarea") {
          input = el("textarea", { id: fieldId, name: spec.name, rows: spec.rows ?? 5 });
        } else if (spec.type === "select") {
          const select = el("select", { id: fieldId, name: spec.name });
          select.append(
            el("option", { value: "" }, labels.choose),
            ...normalizeOptions(spec.options).map((o) => el("option", { value: o.value, disabled: !!o.disabled }, o.label)),
          );
          input = select;
        } else {
          const text = el("input", { id: fieldId, name: spec.name });
          switch (spec.type) {
            case "number":
              // Text with a numeric keyboard: type="number" spins on scroll and hides bad input.
              text.type = "text";
              text.inputMode = Number.isInteger(spec.step ?? 1) ? "numeric" : "decimal";
              break;
            case "email":
              text.type = "email";
              text.autocomplete ||= "email";
              break;
            case "tel":
              text.type = "tel";
              text.autocomplete ||= "tel";
              break;
            default:
              text.type = spec.type;
          }
          if (spec.type === "email" || spec.type === "url") {
            text.spellcheck = false;
            text.autocapitalize = "none";
          }
          if (spec.type === "date" || spec.type === "time" || spec.type === "datetime-local") {
            if (spec.min) text.min = spec.min;
            if (spec.max) text.max = spec.max;
          }
          if ("list" in spec && spec.list) {
            const datalist = el("datalist", { id: `${fieldId}-list` }, ...spec.list.map((value) => el("option", { value })));
            text.setAttribute("list", datalist.id);
            wrapper.append(datalist);
          }
          input = text;
        }
        setAttributes(input, spec);
        if ("readOnly" in spec && spec.readOnly) input.toggleAttribute("readonly", true);
        input.required = !!spec.required;

        const isText = !(input instanceof HTMLSelectElement);
        input.addEventListener(isText ? "input" : "change", () => {
          controller.setValue(spec.name, input.value);
          if (!isText) controller.touch(spec.name);
        });
        input.addEventListener("blur", () => {
          if (input.value !== "") controller.touch(spec.name);
        });

        wrapper.append(el("label", { htmlFor: fieldId, className: "trope-form__label" }, spec.label, ...marker(spec)));
        if (hint) wrapper.append(hint);
        wrapper.append(error, input);
      }

      input.disabled = !!spec.disabled;
      parts.set(spec.name, { ...base, wrapper, describes: input, inputs: [input] });
      return wrapper;
    }

    for (const item of config.fields) {
      if (isGroup(item)) {
        const legend = el("legend", { className: "trope-form__group-legend" }, item.legend);
        const fieldset = el("fieldset", { className: "trope-form__group" }, legend);
        if (item.hint) fieldset.append(el("p", { className: "trope-form__hint" }, item.hint));
        for (const field of controller.fields.filter((f) => f.group === item)) fieldset.append(renderField(field));
        groups.push([item, fieldset]);
        form.append(fieldset);
      } else {
        form.append(renderField(controller.fields.find((f) => f.spec === item)!));
      }
    }

    const submit = el("button", { type: "submit", className: "trope-form__submit" }, labels.submit);
    const actions = el("div", { className: "trope-form__actions" }, submit);
    if (config.onCancel) {
      const cancel = el("button", { type: "button", className: "trope-form__cancel" }, labels.cancel);
      cancel.addEventListener("click", () => controller.cancel());
      actions.append(cancel);
    }
    form.append(actions);

    // Following a summary link focuses the field (not just scrolls to it) and shows its label.
    summaryList.addEventListener("click", (event) => {
      const link = (event.target as Element).closest("a");
      if (!link) return;
      event.preventDefault();
      const name = link.dataset.field!;
      const p = parts.get(name);
      if (!p) return;
      const target = p.inputs.find((i) => "checked" in i && (i as HTMLInputElement).checked) ?? p.inputs[0];
      target?.focus();
      (p.wrapper.querySelector("legend, label") ?? p.wrapper).scrollIntoView?.({ block: "center" });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      void controller.submit();
    });

    let lastFailed = controller.getState().failedSubmits;

    function sync() {
      const state = controller.getState();

      // `inert` as well as `hidden`: if page CSS overrides [hidden] (any `display:` rule on the
      // class does), a hidden field still can't take focus or be read out.
      const conceal = (node: HTMLElement, hide: boolean) => {
        node.hidden = hide;
        node.inert = hide;
      };
      for (const [group, fieldset] of groups) conceal(fieldset, !(group.showWhen?.(state.values) ?? true));

      for (const [name, p] of parts) {
        conceal(p.wrapper, !controller.isVisible(p.field));
        const value = state.values[name];
        const { spec } = p.field;
        for (const input of p.inputs) {
          if (spec.type === "radio") (input as HTMLInputElement).checked = input.value === value;
          else if (isCheckboxGroup(spec)) (input as HTMLInputElement).checked = Array.isArray(value) && value.includes(input.value);
          else if (spec.type === "checkbox") (input as HTMLInputElement).checked = !!value;
          else if (input.value !== String(value ?? "")) {
            input.value = String(value ?? "");
          }
        }

        const message = state.errors[name];
        p.error.hidden = !message;
        p.errorText.textContent = message ?? "";
        const describedBy = [p.hintId, message ? p.error.id : undefined].filter(Boolean).join(" ");
        if (describedBy) p.describes.setAttribute("aria-describedby", describedBy);
        else p.describes.removeAttribute("aria-describedby");
        for (const input of p.inputs) {
          if (message && p.describes === input) input.setAttribute("aria-invalid", "true");
          else input.removeAttribute("aria-invalid");
        }
        p.wrapper.classList.toggle("trope-form__field--error", !!message);
      }

      // The summary lists every current error, in form order, while there are any.
      const entries = controller.fields
        .filter((f) => state.errors[f.spec.name] && controller.isVisible(f))
        .map((f) => {
          const target = parts.get(f.spec.name)!.inputs[0]!;
          const link = el("a", { href: `#${target.id}` }, state.errors[f.spec.name]!);
          link.dataset.field = f.spec.name;
          return el("li", {}, link);
        });
      if (state.formError) entries.unshift(el("li", {}, state.formError));
      summaryList.replaceChildren(...entries);
      summary.hidden = entries.length === 0;

      if (state.failedSubmits !== lastFailed) {
        lastFailed = state.failedSubmits;
        summary.focus();
      }

      const busy = state.status === "submitting";
      form.setAttribute("aria-busy", String(busy));
      submit.textContent = busy ? labels.submitting : labels.submit;
    }

    const unsubscribe = controller.subscribe(sync);
    sync();
    host.append(form);

    return () => {
      unsubscribe();
      form.remove();
    };
  },
};
