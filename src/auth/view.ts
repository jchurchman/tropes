import type { FormController } from "../form/core";
import type { FormRenderer } from "../form/html-renderer";
import { el } from "../shared/dom";
import { resolveLabels, type AuthConfig } from "./config";

/** Draw the provider buttons, the form (with `renderer`) and the links. Returns a function that removes them. */
export function mountAuth(host: HTMLElement, config: AuthConfig, controller: FormController, renderer: FormRenderer): () => void {
  const labels = resolveLabels(config);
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

  const unmountForm = renderer.mount(formHost, controller);
  host.append(root);
  return () => {
    unmountForm();
    root.remove();
  };
}

function linksFor(config: AuthConfig, labels: ReturnType<typeof resolveLabels>): [string, string][] {
  const { links = {}, mode } = config;
  const out: [string, string][] = [];
  if (mode === "sign-in" && links.forgotPassword) out.push([links.forgotPassword, labels.forgotPassword]);
  if (mode === "sign-in" && links.signUp) out.push([links.signUp, labels.signUp]);
  if (mode !== "sign-in" && links.signIn) out.push([links.signIn, labels.signIn]);
  return out;
}
