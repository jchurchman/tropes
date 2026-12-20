import { beforeAll, describe, expect, it, vi } from "vitest";
import { defineAuthElement, type TropeAuthElement } from "./element";

beforeAll(() => defineAuthElement());

function mount(config: TropeAuthElement["config"]) {
  const el = document.createElement("trope-auth");
  el.config = config;
  document.body.append(el);
  return el;
}

describe("<trope-auth>", () => {
  it("renders a labelled light-DOM form with autocomplete tokens", () => {
    const el = mount({ mode: "sign-in", onSubmit: () => {} });
    expect(el.shadowRoot).toBeNull();
    const email = el.querySelector<HTMLInputElement>("input[name=email]")!;
    expect(email.type).toBe("email");
    expect(email.getAttribute("autocomplete")).toBe("email");
    expect(el.querySelector(`label[for="${email.id}"]`)?.textContent).toBe("Email");
    expect(el.querySelector("input[name=password]")?.getAttribute("autocomplete")).toBe(
      "current-password",
    );
    el.remove();
  });

  it("marks invalid fields and fires trope-auth:error", async () => {
    const el = mount({ mode: "reset", onSubmit: () => {} });
    const onError = vi.fn();
    el.addEventListener("trope-auth:error", onError);
    await el.controller!.submit();
    const email = el.querySelector<HTMLInputElement>("input[name=email]")!;
    expect(email.getAttribute("aria-invalid")).toBe("true");
    const error = document.getElementById(email.getAttribute("aria-describedby")!);
    expect(error?.textContent).toBe("Email is required.");
    expect(onError).toHaveBeenCalledOnce();
    el.remove();
  });

  it("fires trope-auth:success after a good submit", async () => {
    const el = mount({ mode: "reset", onSubmit: () => {} });
    const onSuccess = vi.fn();
    el.addEventListener("trope-auth:success", onSuccess);
    el.controller!.setValue("email", "a@b.co");
    await el.controller!.submit();
    expect(onSuccess).toHaveBeenCalledOnce();
    el.remove();
  });

  it("only renders links that fit the mode", () => {
    const el = mount({
      mode: "sign-in",
      links: { forgotPassword: "/reset", signUp: "/join", signIn: "/login" },
      onSubmit: () => {},
    });
    const hrefs = [...el.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(["/reset", "/join"]);
    el.remove();
  });
});
