import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { authForm, defineAuth, defineAuthElement, type AuthConfig, type TropeAuthElement } from ".";
import { createFormController } from "../form/core";

const noop = () => {};
const fieldsOf = (config: AuthConfig) =>
  authForm(config).fields.map((f) => ("name" in f ? [f.name, (f as { autocomplete?: string }).autocomplete] : []));

describe("authForm", () => {
  it("sign-in: email (as the username) and current password", () => {
    expect(fieldsOf({ mode: "sign-in", onSubmit: noop })).toEqual([
      ["email", "username"],
      ["password", "current-password"],
    ]);
  });

  it("sign-up: username, new password with a length hint, confirm", () => {
    const form = authForm({ mode: "sign-up", identifier: "username", password: { minLength: 12 }, onSubmit: noop });
    expect(form.fields.map((f) => "name" in f && f.name)).toEqual(["username", "password", "confirmPassword"]);
    expect(form.fields[1]).toMatchObject({ autocomplete: "new-password", minLength: 12, hint: "At least 12 characters." });
  });

  it("reset: identifier only; new-password: new password and confirm only", () => {
    expect(fieldsOf({ mode: "reset", onSubmit: noop }).map(([n]) => n)).toEqual(["email"]);
    const form = authForm({ mode: "new-password", onSubmit: noop });
    expect(form.fields.map((f) => "name" in f && f.name)).toEqual(["password", "confirmPassword"]);
    expect(form.fields[0]).toMatchObject({ label: "New password", autocomplete: "new-password" });
    expect(form.labels?.submit).toBe("Set new password");
  });

  it("checks the confirm field matches, and passes auth values to onSubmit", async () => {
    const onSubmit = vi.fn();
    const c = createFormController(authForm({ mode: "new-password", onSubmit }));
    c.setValue("password", "correct-horse");
    c.setValue("confirmPassword", "correct-hose");
    expect(await c.submit()).toBe(false);
    expect(c.getState().errors).toEqual({ confirmPassword: "Passwords do not match." });
    c.setValue("password", "correct-hose");
    expect(c.getState().errors).toEqual({}); // fixing the password clears the confirm error
    expect(await c.submit()).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({ password: "correct-hose", confirmPassword: "correct-hose" });
  });
});

describe("auth initial values", () => {
  const starts = (config: Omit<AuthConfig, "onSubmit">) => createFormController(authForm({ ...config, onSubmit: noop })).getState();

  it("fill the fields the mode has, and aren't unsaved changes", () => {
    const initialValues = { email: "ana@example.com", rememberMe: true };
    expect(starts({ mode: "sign-in", rememberMe: true, initialValues })).toMatchObject({
      values: { email: "ana@example.com", password: "", rememberMe: true },
      unsaved: false,
    });
    expect(starts({ mode: "reset", initialValues }).values).toEqual({ email: "ana@example.com" });
    expect(starts({ mode: "sign-in", identifier: "username", initialValues: { username: "ana" } }).values.username).toBe("ana");
  });

  it("can't hold a password", () => {
    for (const name of ["password", "confirmPassword"]) {
      expect(() => starts({ mode: "sign-up", initialValues: { [name]: "secret" } })).toThrow("password");
    }
  });
});

describe("<trope-auth>", () => {
  beforeAll(() => defineAuthElement());
  afterEach(() => document.body.replaceChildren());

  function mount(config: AuthConfig) {
    const el = document.createElement("trope-auth") as TropeAuthElement;
    el.config = config;
    document.body.append(el);
    return el;
  }

  it("renders the form trope's accessible form inside .trope-auth", () => {
    const el = mount({ mode: "sign-in", rememberMe: true, onSubmit: noop });
    const root = el.querySelector(".trope-auth")!;
    expect(root.getAttribute("data-mode")).toBe("sign-in");
    const email = el.querySelector<HTMLInputElement>("input[name=email]")!;
    expect(email.type).toBe("email");
    expect(email.labels?.[0]?.textContent).toBe("Email");
    expect(el.querySelector("form")?.getAttribute("aria-label")).toBe("Sign in");
    expect(el.querySelector("input[name=rememberMe]")?.closest(".trope-form__field")).not.toBeNull();
    expect(el.querySelectorAll(".trope-form__marker")).toHaveLength(0);
  });

  it("shows provider buttons on sign-in and sign-up and calls onProvider", () => {
    const onProvider = vi.fn();
    const providers = [{ id: "github", label: "GitHub" }];
    const el = mount({ mode: "sign-in", providers, onProvider, onSubmit: noop });
    const button = el.querySelector<HTMLButtonElement>(".trope-auth__provider")!;
    expect(button.textContent).toBe("Continue with GitHub");
    expect(button.type).toBe("button");
    button.click();
    expect(onProvider).toHaveBeenCalledWith("github");
    el.remove();
    expect(mount({ mode: "reset", providers, onSubmit: noop }).querySelector(".trope-auth__provider")).toBeNull();
  });

  it("shows only the links that fit the mode, in a labelled nav", () => {
    const links = { forgotPassword: "/reset", signUp: "/join", signIn: "/login" };
    const hrefs = (el: HTMLElement) => [...el.querySelectorAll(".trope-auth__links a")].map((a) => [a.getAttribute("href"), a.textContent]);
    expect(hrefs(mount({ mode: "sign-in", links, onSubmit: noop }))).toEqual([
      ["/reset", "Forgot password?"],
      ["/join", "Create an account"],
    ]);
    expect(hrefs(mount({ mode: "new-password", links, onSubmit: noop }))).toEqual([["/login", "Back to sign in"]]);
    expect(document.querySelector(".trope-auth__links")?.getAttribute("aria-label")).toBe("More options");
  });

  it("fires trope-auth:error with the error summary focused, then trope-auth:success", async () => {
    const el = mount(defineAuth({ mode: "reset", onSubmit: noop }));
    const onError = vi.fn();
    const onSuccess = vi.fn();
    el.addEventListener("trope-auth:error", onError);
    el.addEventListener("trope-auth:success", onSuccess);
    await el.controller!.submit();
    expect(onError).toHaveBeenCalledOnce();
    expect(document.activeElement?.className).toBe("trope-form__summary");
    el.controller!.setValue("email", "a@b.co");
    await el.controller!.submit();
    expect(onSuccess).toHaveBeenCalledOnce();
  });
});
