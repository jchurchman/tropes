import { describe, expect, it, vi } from "vitest";
import type { StandardSchemaV1 } from "../schema/standard-schema";
import { createAuthController, deriveFields } from "./core";

const noop = () => {};

describe("deriveFields", () => {
  it("sign-in: email + current-password", () => {
    const fields = deriveFields({ mode: "sign-in", onSubmit: noop });
    expect(fields.map((f) => [f.name, f.autocomplete])).toEqual([
      ["email", "email"],
      ["password", "current-password"],
    ]);
  });

  it("sign-up: username, new-password with min length, confirm", () => {
    const fields = deriveFields({ mode: "sign-up", identifier: "username", onSubmit: noop });
    expect(fields.map((f) => f.name)).toEqual(["username", "password", "confirmPassword"]);
    expect(fields[1]).toMatchObject({ autocomplete: "new-password", minLength: 8 });
  });

  it("reset: identifier only", () => {
    expect(deriveFields({ mode: "reset", onSubmit: noop }).map((f) => f.name)).toEqual(["email"]);
  });
});

describe("submit", () => {
  it("blocks on built-in rules and does not call onSubmit", async () => {
    const onSubmit = vi.fn();
    const c = createAuthController({ mode: "sign-up", onSubmit });
    c.setValue("email", "nope");
    c.setValue("password", "short");
    c.setValue("confirmPassword", "other");
    expect(await c.submit()).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(c.getState().errors).toEqual({
      email: "Enter a valid email address.",
      password: "Password must be at least 8 characters.",
      confirmPassword: "Passwords do not match.",
    });
  });

  it("calls onSubmit with values when valid", async () => {
    const onSubmit = vi.fn();
    const c = createAuthController({ mode: "sign-in", rememberMe: true, onSubmit });
    c.setValue("email", "a@b.co");
    c.setValue("password", "x");
    c.setValue("rememberMe", true);
    expect(await c.submit()).toBe(true);
    expect(onSubmit).toHaveBeenCalledWith({ email: "a@b.co", password: "x", rememberMe: true });
    expect(c.getState().status).toBe("success");
  });

  it("shows field and form errors returned by onSubmit", async () => {
    const c = createAuthController({
      mode: "sign-in",
      onSubmit: () => ({ error: "Bad credentials", fieldErrors: { password: "Wrong" } }),
    });
    c.setValue("email", "a@b.co");
    c.setValue("password", "x");
    expect(await c.submit()).toBe(false);
    expect(c.getState()).toMatchObject({
      status: "error",
      formError: "Bad credentials",
      errors: { password: "Wrong" },
    });
  });

  it("turns a throw into the generic message", async () => {
    const c = createAuthController({
      mode: "reset",
      onSubmit: () => {
        throw new Error("boom");
      },
    });
    c.setValue("email", "a@b.co");
    await c.submit();
    expect(c.getState().formError).toBe("Something went wrong. Please try again.");
  });

  it("maps Standard Schema issues to fields and the form", async () => {
    const schema: StandardSchemaV1 = {
      "~standard": {
        version: 1,
        vendor: "test",
        validate: () => ({
          issues: [
            { message: "Use a company email", path: ["email"] },
            { message: "Signups are closed" },
          ],
        }),
      },
    };
    const onSubmit = vi.fn();
    const c = createAuthController({ mode: "reset", schema, onSubmit });
    c.setValue("email", "a@b.co");
    expect(await c.submit()).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(c.getState()).toMatchObject({
      errors: { email: "Use a company email" },
      formError: "Signups are closed",
    });
  });
});

describe("live error clearing", () => {
  it("clears a field error as soon as the value is fixed", async () => {
    const c = createAuthController({ mode: "reset", onSubmit: noop });
    await c.submit();
    expect(c.getState().errors.email).toBeDefined();
    c.setValue("email", "a@b.co");
    expect(c.getState().errors.email).toBeUndefined();
  });

  it("re-checks confirm when password changes", async () => {
    const c = createAuthController({ mode: "sign-up", onSubmit: noop });
    c.setValue("email", "a@b.co");
    c.setValue("password", "longenough1");
    c.setValue("confirmPassword", "longenough2");
    await c.submit();
    expect(c.getState().errors.confirmPassword).toBeDefined();
    c.setValue("password", "longenough2");
    expect(c.getState().errors.confirmPassword).toBeUndefined();
  });
});
