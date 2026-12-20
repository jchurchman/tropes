import type { FieldName } from "./config";
import type { AuthController, AuthState, FieldSpec } from "./core";
import type { AuthRenderer } from "./renderer";

let instanceCount = 0;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

interface FieldParts {
  input: HTMLInputElement;
  error: HTMLElement;
}

/**
 * Plain semantic HTML: a <form> with real <label>s, autocomplete tokens, aria-invalid and
 * aria-describedby error text, and a live region for form-level errors. Unstyled except for
 * class names (trope-auth, trope-auth__field, ...) the host page can target.
 */
export const htmlRenderer: AuthRenderer = {
  mount(host, controller) {
    const id = `trope-auth-${++instanceCount}`;
    const { labels, config } = controller;
    const parts = new Map<FieldName, FieldParts>();

    const form = el("form", {
      className: "trope-auth",
      noValidate: true, // our messages, consistently; required/minlength stay on as semantics
      method: "post",
    });
    form.setAttribute("aria-label", labels.submit);
    form.dataset.mode = config.mode;

    const formError = el("p", { className: "trope-auth__form-error", id: `${id}-form-error` });
    formError.setAttribute("role", "alert");
    formError.hidden = true;
    form.append(formError);

    for (const field of controller.fields) {
      form.append(renderField(field));
    }

    const submit = el("button", { type: "submit", className: "trope-auth__submit" }, labels.submit);
    form.append(submit);

    const links = renderLinks(controller);
    if (links) form.append(links);

    function renderField(field: FieldSpec): HTMLElement {
      const inputId = `${id}-${field.name}`;
      const error = el("p", { className: "trope-auth__error", id: `${inputId}-error` });
      error.hidden = true;
      const input = el("input", {
        id: inputId,
        name: field.name,
        type: field.kind,
        autocomplete: field.autocomplete as AutoFill,
        required: field.required,
      });
      if (field.minLength) input.minLength = field.minLength;
      if (field.kind === "email" || field.name === "username") {
        input.autocapitalize = "none";
        input.spellcheck = false;
      }

      input.addEventListener("input", () => {
        controller.setValue(field.name, field.kind === "checkbox" ? input.checked : input.value);
      });
      input.addEventListener("blur", () => {
        if (field.kind !== "checkbox" && input.value !== "") controller.touch(field.name);
      });
      parts.set(field.name, { input, error });

      const label = el("label", { htmlFor: inputId }, field.label);
      const wrapper = el("div", { className: `trope-auth__field trope-auth__field--${field.kind}` });
      if (field.kind === "checkbox") wrapper.append(input, label);
      else wrapper.append(label, input, error);
      return wrapper;
    }

    function sync(state: AuthState) {
      for (const [name, { input, error }] of parts) {
        const message = state.errors[name];
        error.textContent = message ?? "";
        error.hidden = !message;
        if (message) {
          input.setAttribute("aria-invalid", "true");
          input.setAttribute("aria-describedby", error.id);
        } else {
          input.removeAttribute("aria-invalid");
          input.removeAttribute("aria-describedby");
        }
      }
      formError.textContent = state.formError ?? "";
      formError.hidden = !state.formError;

      const busy = state.status === "submitting";
      submit.disabled = busy;
      submit.textContent = busy ? labels.submitting : labels.submit;
      form.setAttribute("aria-busy", String(busy));
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      await controller.submit();
      const state = controller.getState();
      if (state.status === "error") {
        // Send focus to the first broken field so keyboard and screen-reader users land on it.
        const first = controller.fields.find((f) => state.errors[f.name]);
        if (first) parts.get(first.name)?.input.focus();
      }
    });

    const unsubscribe = controller.subscribe(sync);
    sync(controller.getState());
    host.append(form);

    return () => {
      unsubscribe();
      form.remove();
    };
  },
};

function renderLinks(controller: AuthController): HTMLElement | null {
  const { links = {}, mode } = controller.config;
  const { labels } = controller;
  const items: [string, string][] = [];
  if (mode === "sign-in" && links.forgotPassword) items.push([links.forgotPassword, labels.forgotPassword]);
  if (mode !== "sign-up" && links.signUp) items.push([links.signUp, labels.signUp]);
  if (mode !== "sign-in" && links.signIn) items.push([links.signIn, labels.signIn]);
  if (items.length === 0) return null;
  return el(
    "ul",
    { className: "trope-auth__links" },
    ...items.map(([href, text]) => el("li", {}, el("a", { href }, text))),
  );
}
