import { el } from "../shared/dom";

export interface ConsentCategory {
  /** e.g. "analytics". "essential" is conventional for the always-on one. */
  id: string;
  label: string;
  /** What these cookies do, in plain words. Shown under the checkbox. */
  description: string;
  /** Always on and can't be turned off (essential cookies). */
  required?: boolean;
}

export interface Consent {
  /** The config's version this was given for; a new version asks again. */
  version: string;
  /** ISO time the choice was made. */
  given: string;
  /** How it was made: the banner's buttons, the settings dialog, or a Global Privacy Control signal. */
  source: "accept-all" | "reject-all" | "choose" | "gpc";
  categories: Record<string, boolean>;
}

export interface ConsentLabels {
  region: string;
  heading: string;
  message: string;
  accept: string;
  reject: string;
  choose: string;
  policy: string;
  accepted: string;
  rejected: string;
  saved: string;
  change: string;
  hide: string;
  dialogTitle: string;
  save: string;
  cancel: string;
  alwaysOn: string;
}

export interface ConsentConfig {
  /** Every kind of cookie the site sets. Optional ones start off until someone says yes. */
  categories: ConsentCategory[];
  /** Your cookie policy. Linked from the banner and the settings dialog. */
  policyHref?: string;
  /** Change this when the categories change, to ask everyone again. Default "1". */
  version?: string;
  /**
   * The choice your app has saved: undefined while you're still loading it (nothing is shown), or
   * null if there isn't one (the banner asks). Change it later with the controller's `choice`.
   */
  choice: Consent | null | undefined;
  /** Called with the choice whenever it's made or changed. Save it, and load or remove scripts here. */
  onChange?: (consent: Consent) => void;
  /**
   * Treat a browser's Global Privacy Control signal (navigator.globalPrivacyControl) as rejecting
   * every optional category, without showing the banner. Default true.
   */
  honorGlobalPrivacyControl?: boolean;
  /** Where the banner goes; it's inserted first, so it's early in the reading and tab order. Default document.body. */
  container?: HTMLElement;
  labels?: Partial<ConsentLabels>;
}

export interface ConsentController {
  /**
   * The current choice; see the config's `choice`. Set it when your app's copy arrives or changes,
   * or to null to ask again. No need to set what onChange just gave you.
   */
  choice: Consent | null | undefined;
  /** True if this category may be used now. Required categories always are. */
  has(category: string): boolean;
  /** Open the settings dialog, e.g. from a "Cookie settings" link in your footer. */
  openSettings(): void;
  destroy(): void;
}

export function defineConsent(config: ConsentConfig): ConsentConfig {
  return config;
}

function resolveLabels(config: ConsentConfig): ConsentLabels {
  return {
    region: "Cookie consent",
    heading: "Cookies on this site",
    message: "We use some essential cookies to make this site work. We'd also like to set additional cookies, but only if you agree.",
    accept: "Accept additional cookies",
    reject: "Reject additional cookies",
    choose: "Choose which cookies",
    policy: "Cookie policy",
    accepted: "You've accepted additional cookies.",
    rejected: "You've rejected additional cookies.",
    saved: "Your cookie settings were saved.",
    change: "change your cookie settings",
    hide: "Hide this message",
    dialogTitle: "Cookie settings",
    save: "Save cookie settings",
    cancel: "Cancel",
    alwaysOn: "Always on",
    ...config.labels,
  };
}

/**
 * A cookie banner that asks before setting optional cookies, following the GOV.UK pattern:
 * accept and reject are equally prominent buttons, the banner sits first in the page (not a
 * modal, never takes focus on load), and after a choice a short confirmation replaces it and
 * takes focus. "Choose" opens a native modal <dialog> with a labelled checkbox per category;
 * required ones are shown as always on. Unstyled except trope-consent* classes. Your app keeps the
 * choice: pass it in as `choice`, and save what `onChange` gives you.
 */
export function setupConsent(config: ConsentConfig): ConsentController {
  const labels = resolveLabels(config);
  const version = config.version ?? "1";
  const optional = config.categories.filter((c) => !c.required);

  let current: Consent | null | undefined;
  let asking = false;

  const root = el("section", { className: "trope-consent" });
  root.setAttribute("aria-label", labels.region);
  (config.container ?? document.body).prepend(root);
  let dialog: HTMLDialogElement | undefined;

  function consentOf(source: Consent["source"], categories: Record<string, boolean>): Consent {
    for (const c of config.categories) if (c.required) categories[c.id] = true;
    return { version, given: new Date().toISOString(), source, categories };
  }

  function record(source: Consent["source"], categories: Record<string, boolean>) {
    const made = consentOf(source, categories);
    current = made;
    config.onChange?.(made);
    showConfirmation(source);
  }

  const all = (value: boolean) => Object.fromEntries(optional.map((c) => [c.id, value]));

  function policyLink() {
    return config.policyHref ? el("a", { href: config.policyHref, className: "trope-consent__policy" }, labels.policy) : null;
  }

  function showBanner() {
    if (asking) return;
    asking = true;
    const hadFocus = root.contains(document.activeElement);
    const heading = el("h2", { className: "trope-consent__heading", tabIndex: -1 }, labels.heading);
    const accept = el("button", { type: "button", className: "trope-consent__accept" }, labels.accept);
    const reject = el("button", { type: "button", className: "trope-consent__reject" }, labels.reject);
    const choose = el("button", { type: "button", className: "trope-consent__choose" }, labels.choose);
    accept.addEventListener("click", () => record("accept-all", all(true)));
    reject.addEventListener("click", () => record("reject-all", all(false)));
    choose.addEventListener("click", () => openSettings());
    const actions = el("div", { className: "trope-consent__actions" }, accept, reject, choose);
    const link = policyLink();
    if (link) actions.append(link);
    root.replaceChildren(heading, el("p", { className: "trope-consent__message" }, labels.message), actions);
    root.hidden = false;
    if (hadFocus) heading.focus();
  }

  function hide() {
    asking = false;
    root.hidden = true;
    root.replaceChildren();
  }

  function showConfirmation(source: Consent["source"]) {
    asking = false;
    const text = source === "accept-all" ? labels.accepted : source === "reject-all" ? labels.rejected : labels.saved;
    const change = el("button", { type: "button", className: "trope-consent__change" }, labels.change);
    change.addEventListener("click", () => openSettings());
    const message = el("p", { className: "trope-consent__confirmation", tabIndex: -1 }, `${text} You can `, change, " at any time.");
    message.setAttribute("role", "status");
    const hideButton = el("button", { type: "button", className: "trope-consent__hide" }, labels.hide);
    hideButton.addEventListener("click", hide);
    root.replaceChildren(message, el("div", { className: "trope-consent__actions" }, hideButton));
    root.hidden = false;
    // Focus the confirmation, so keyboard and screen-reader users hear what happened and
    // don't land on <body> now that the button they pressed is gone.
    message.focus();
  }

  function openSettings() {
    dialog?.remove();
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const title = el("h2", { id: `trope-consent-title-${Math.random().toString(36).slice(2, 8)}`, className: "trope-consent__dialog-title" }, labels.dialogTitle);
    const form = el("form", { method: "dialog", className: "trope-consent__form" });
    const boxes = config.categories.map((category, i) => {
      const id = `${title.id}-${i}`;
      const box = el("input", { type: "checkbox", id, name: category.id });
      box.checked = category.required ? true : (current?.categories[category.id] ?? false);
      if (category.required) {
        box.disabled = true;
        box.setAttribute("aria-describedby", `${id}-desc ${id}-always`);
      } else {
        box.setAttribute("aria-describedby", `${id}-desc`);
      }
      const label = el("label", { htmlFor: id }, category.label);
      const parts: Node[] = [el("div", { className: "trope-consent__option" }, box, label)];
      if (category.required) parts.push(el("p", { id: `${id}-always`, className: "trope-consent__always" }, labels.alwaysOn));
      parts.push(el("p", { id: `${id}-desc`, className: "trope-consent__description" }, category.description));
      form.append(el("div", { className: "trope-consent__category" }, ...parts));
      return box;
    });
    const save = el("button", { type: "submit", value: "save", className: "trope-consent__save" }, labels.save);
    const cancel = el("button", { type: "button", className: "trope-consent__cancel" }, labels.cancel);
    const actions = el("div", { className: "trope-consent__actions" }, save, cancel);
    const link = policyLink();
    if (link) actions.append(link);
    form.append(actions);
    dialog = el("dialog", { className: "trope-consent__dialog" }, title, form);
    dialog.setAttribute("aria-labelledby", title.id);
    document.body.append(dialog);

    const d = dialog;
    cancel.addEventListener("click", () => d.close(""));
    d.addEventListener("close", () => {
      const saved = d.returnValue === "save";
      d.remove();
      if (dialog === d) dialog = undefined;
      if (saved) {
        record("choose", Object.fromEntries(boxes.filter((b) => !b.disabled).map((b) => [b.name, b.checked])));
      } else if (opener?.isConnected) {
        opener.focus();
      }
    });
    d.showModal();
    boxes.find((b) => !b.disabled)?.focus();
  }

  let gpcChoice: Consent | undefined;
  function globalPrivacyControl(): Consent | undefined {
    const signal = (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    if (!signal || config.honorGlobalPrivacyControl === false) return undefined;
    if (!gpcChoice) {
      const made = (gpcChoice = consentOf("gpc", all(false)));
      // Reported once, and after setupConsent has returned, so onChange can use the controller.
      queueMicrotask(() => config.onChange?.(made));
    }
    return gpcChoice;
  }

  function setChoice(next: Consent | null | undefined) {
    if (next && next.version !== version) next = null;
    current = next === null ? (globalPrivacyControl() ?? null) : next;
    if (current === null) showBanner();
    else if (asking) hide();
  }

  root.hidden = true;
  setChoice(config.choice);

  return {
    get choice() {
      return current;
    },
    set choice(next) {
      setChoice(next);
    },
    has: (id) => config.categories.some((c) => c.id === id && c.required) || current?.categories[id] === true,
    openSettings,
    destroy() {
      dialog?.remove();
      root.remove();
    },
  };
}
