import { createFormController, type FormController, type FormState } from "../form/core";
import { htmlRenderer, type FormRenderer } from "../form/html-renderer";
import { el } from "../shared/dom";
import { resolveLabels, type AuthConfig } from "./config";
import { authForm } from "./form";
import { warnBeforeReset } from "../shared/unsaved";
import { BaseElement, registerElement } from "../shared/element";

export interface AuthEventDetail {
  state: FormState;
}

/**
 * <trope-auth>: give it a config as a property. Draws, in light DOM: third-party sign-in buttons
 * (sign-in and sign-up, when `providers` is set), the form (by the form trope, so it shares its
 * validation, error summary and accessibility), and the links that fit the mode. Fires
 * "trope-auth:success" and "trope-auth:error" (bubbling, composed) after each submit attempt.
 * `renderer` swaps how the form part is drawn.
 */
export class TropeAuthElement extends BaseElement {
  #config?: AuthConfig;
  #renderer: FormRenderer = htmlRenderer;
  #controller?: FormController;
  #unmount?: () => void;

  get config(): AuthConfig | undefined {
    return this.#config;
  }
  set config(config: AuthConfig | undefined) {
    if (config !== this.#config) warnBeforeReset(this, this.#controller?.getState().unsaved ?? false, config);
    this.#config = config;
    this.#remount();
  }

  get renderer(): FormRenderer {
    return this.#renderer;
  }
  set renderer(renderer: FormRenderer) {
    this.#renderer = renderer;
    this.#remount();
  }

  get controller(): FormController | undefined {
    return this.#controller;
  }

  connectedCallback() {
    this.#remount();
  }

  disconnectedCallback() {
    this.#unmount?.();
    this.#unmount = undefined;
  }

  #remount() {
    this.#unmount?.();
    this.#unmount = undefined;
    this.#controller = undefined;
    if (!this.isConnected || !this.#config) return;

    const config = this.#config;
    const labels = resolveLabels(config);
    const controller = createFormController(authForm(config));
    const root = el("div", { className: "trope-auth" });
    root.dataset.mode = config.mode;

    const providers = config.mode === "sign-in" || config.mode === "sign-up" ? (config.providers ?? []) : [];
    if (providers.length) {
      const list = el(
        "ul",
        { className: "trope-auth__providers" },
        ...providers.map((provider) => {
          const button = el("button", { type: "button", className: "trope-auth__provider" }, `${labels.continueWith} ${provider.label}`);
          button.dataset.provider = provider.id;
          button.addEventListener("click", () => void config.onProvider?.(provider.id));
          return el("li", {}, button);
        }),
      );
      root.append(list, el("p", { className: "trope-auth__or" }, labels.or));
    }

    const formHost = el("div", { className: "trope-auth__form" });
    root.append(formHost);

    const links = linksFor(config, labels);
    if (links.length) {
      const nav = el(
        "nav",
        { className: "trope-auth__links" },
        el("ul", {}, ...links.map(([href, text]) => el("li", {}, el("a", { href }, text)))),
      );
      nav.setAttribute("aria-label", labels.links);
      root.append(nav);
    }

    let previous = controller.getState().status;
    const stop = controller.subscribe((state) => {
      if (state.status === previous) return;
      previous = state.status;
      if (state.status === "success" || state.status === "error") {
        this.dispatchEvent(
          new CustomEvent<AuthEventDetail>(`trope-auth:${state.status}`, {
            detail: { state },
            bubbles: true,
            composed: true,
          }),
        );
      }
    });
    const unmountForm = this.#renderer.mount(formHost, controller);
    this.append(root);
    this.#controller = controller;
    this.#unmount = () => {
      stop();
      unmountForm();
      root.remove();
    };
  }
}

function linksFor(config: AuthConfig, labels: ReturnType<typeof resolveLabels>): [string, string][] {
  const { links = {}, mode } = config;
  const out: [string, string][] = [];
  if (mode === "sign-in" && links.forgotPassword) out.push([links.forgotPassword, labels.forgotPassword]);
  if (mode === "sign-in" && links.signUp) out.push([links.signUp, labels.signUp]);
  if (mode !== "sign-in" && links.signIn) out.push([links.signIn, labels.signIn]);
  return out;
}

export function defineAuthElement(tagName = "trope-auth"): void {
  registerElement(tagName, TropeAuthElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "trope-auth": TropeAuthElement;
  }
}
