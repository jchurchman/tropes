import { el } from "../shared/dom";

export interface DialogAction<Value> {
  label: string;
  value: Value;
  /** "danger" marks destructive actions (styling hook, and they never get initial focus). */
  variant?: "primary" | "danger";
  /** Gets focus when the dialog opens. Default: the first non-danger action. */
  autofocus?: boolean;
}

export interface DialogConfig<Value> {
  title: string;
  /** Text or nodes under the title; becomes the dialog's accessible description. */
  body?: string | Node;
  actions: DialogAction<Value>[];
  /**
   * What Escape or a click on the backdrop resolves to. Omit to make the dialog undismissable
   * that way (Escape is then ignored and only the actions close it).
   */
  dismissValue?: Value;
  /** Extra class on the <dialog>, for styling variants. */
  className?: string;
}

let instanceCount = 0;

/**
 * Open a modal <dialog> and resolve with the value of the action the user picks. Native
 * showModal() supplies focus containment, Escape, the inert background and top-layer stacking;
 * this adds labelling, safe initial focus, backdrop dismissal, focus return to whatever was
 * focused before, and removal from the page afterwards. Unstyled except trope-dialog* classes.
 */
export function openDialog<Value>(config: DialogConfig<Value>, extra?: Node): Promise<Value> {
  const id = `trope-dialog-${++instanceCount}`;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const dismissable = "dismissValue" in config;

  const title = el("h2", { id: `${id}-title`, className: "trope-dialog__title" }, config.title);
  const form = el("form", { method: "dialog", className: "trope-dialog__form" }, title);
  if (config.body !== undefined) {
    form.append(el("div", { id: `${id}-body`, className: "trope-dialog__body" }, config.body));
  }
  if (extra) form.append(extra);

  // Only the primary action submits, so Enter in a field picks it rather than whichever button
  // comes first; the others close the dialog directly.
  const primary = Math.max(config.actions.findIndex((a) => a.variant === "primary"), 0);
  const buttons = config.actions.map((action, index) => {
    const button = el(
      "button",
      { type: index === primary ? "submit" : "button", value: String(index), className: "trope-dialog__action" },
      action.label,
    );
    if (index !== primary) button.addEventListener("click", () => dialog.close(String(index)));
    if (action.variant) button.dataset.variant = action.variant;
    return button;
  });
  form.append(el("div", { className: "trope-dialog__actions" }, ...buttons));

  const dialog = el("dialog", { className: ["trope-dialog", config.className].filter(Boolean).join(" ") }, form);
  dialog.setAttribute("aria-labelledby", title.id);
  if (config.body !== undefined) dialog.setAttribute("aria-describedby", `${id}-body`);

  const preferred =
    config.actions.findIndex((a) => a.autofocus) >= 0
      ? config.actions.findIndex((a) => a.autofocus)
      : config.actions.findIndex((a) => a.variant !== "danger");
  const focusTarget = extra instanceof HTMLElement ? extra.querySelector<HTMLElement>("input, textarea, select") : null;
  (focusTarget ?? buttons[Math.max(preferred, 0)])?.setAttribute("autofocus", "");

  return new Promise<Value>((resolve) => {
    dialog.addEventListener("cancel", (event) => {
      if (!dismissable) event.preventDefault();
    });
    // The backdrop belongs to the <dialog>, so check the click fell outside its box (a click
    // on the dialog's own padding also targets the <dialog>).
    dialog.addEventListener("click", (event) => {
      if (!dismissable || event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside =
        event.clientX >= box.left && event.clientX <= box.right &&
        event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) dialog.close("");
    });
    dialog.addEventListener("close", () => {
      const index = Number.parseInt(dialog.returnValue, 10);
      const action = Number.isNaN(index) ? undefined : config.actions[index];
      dialog.remove();
      opener?.focus();
      resolve(action ? action.value : (config.dismissValue as Value));
    });

    document.body.append(dialog);
    dialog.showModal();
  });
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Styles the confirm button as dangerous and puts initial focus on Cancel. */
  destructive?: boolean;
}

/** Resolves true if the user confirms; false for Cancel, Escape or a backdrop click. */
export function confirm(options: ConfirmOptions): Promise<boolean> {
  return openDialog({
    title: options.title,
    body: options.message,
    dismissValue: false,
    actions: [
      { label: options.cancelLabel ?? "Cancel", value: false },
      {
        label: options.confirmLabel ?? "OK",
        value: true,
        variant: options.destructive ? "danger" : "primary",
        autofocus: !options.destructive,
      },
    ],
  });
}

/** Shows a message with one button. Resolves when it closes, however it closes. */
export function alert(options: { title: string; message?: string; okLabel?: string }): Promise<void> {
  return openDialog<void>({
    title: options.title,
    body: options.message,
    dismissValue: undefined,
    actions: [{ label: options.okLabel ?? "OK", value: undefined, variant: "primary" }],
  });
}

export interface PromptOptions {
  title: string;
  message?: string;
  /** The input's visible label. */
  label: string;
  defaultValue?: string;
  type?: "text" | "email" | "url" | "number" | "password";
  autocomplete?: string;
  /** Return an error message to keep the dialog open, or nothing to accept. */
  validate?: (value: string) => string | undefined;
  submitLabel?: string;
  cancelLabel?: string;
}

/** Asks for one value. Resolves with the text, or null for Cancel, Escape or a backdrop click. */
export function prompt(options: PromptOptions): Promise<string | null> {
  const id = `trope-dialog-input-${++instanceCount}`;
  const input = el("input", {
    id,
    name: "value",
    type: options.type ?? "text",
    value: options.defaultValue ?? "",
  });
  if (options.autocomplete) input.setAttribute("autocomplete", options.autocomplete);
  const error = el("p", { id: `${id}-error`, className: "trope-dialog__error", hidden: true });
  const field = el(
    "div",
    { className: "trope-dialog__field" },
    el("label", { htmlFor: id }, options.label),
    input,
    error,
  );

  const showError = (message: string | undefined) => {
    error.textContent = message ?? "";
    error.hidden = !message;
    if (message) {
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", error.id);
    } else {
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  };
  input.addEventListener("input", () => {
    if (!error.hidden) showError(options.validate?.(input.value));
  });

  const result = openDialog<boolean>(
    {
      title: options.title,
      body: options.message,
      dismissValue: false,
      actions: [
        { label: options.cancelLabel ?? "Cancel", value: false },
        { label: options.submitLabel ?? "OK", value: true, variant: "primary" },
      ],
    },
    field,
  );

  // The OK button submits (Enter in the input does too); block the close while invalid.
  field.closest("form")!.addEventListener("submit", (event) => {
    const message = options.validate?.(input.value);
    if (message) {
      event.preventDefault();
      showError(message);
      input.focus();
    }
  });

  return result.then((ok) => (ok ? input.value : null));
}
