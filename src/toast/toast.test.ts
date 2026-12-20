import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setupToasts, teardownToasts, toast } from ".";

beforeEach(() => {
  vi.useFakeTimers();
  setupToasts();
});
afterEach(() => {
  teardownToasts();
  vi.useRealTimers();
  document.body.replaceChildren();
});

const toasts = () => [...document.querySelectorAll<HTMLElement>(".trope-toast")];
const region = (role: string) => document.querySelector(`.trope-toasts [role=${role}]`)!;

describe("toast", () => {
  it("lives in a labelled region and announces only the message, politely", async () => {
    toast("Saved.", { kind: "success" });
    expect(document.querySelector(".trope-toasts")?.getAttribute("aria-label")).toBe("Notifications");
    await vi.advanceTimersByTimeAsync(60);
    expect(region("status").textContent).toBe("Saved.");
    expect(region("alert").textContent).toBe("");
    // The visible list isn't a live region, so its buttons aren't read out with the message.
    expect(document.querySelector(".trope-toasts__list")?.getAttribute("role")).toBeNull();
  });

  it("announces errors assertively and keeps them until dismissed", async () => {
    const handle = toast("Couldn't save.", { kind: "error" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(region("alert").textContent).toBe("Couldn't save.");
    expect(toasts()).toHaveLength(1);
    toasts()[0]!.querySelector<HTMLButtonElement>(".trope-toast__dismiss")!.click();
    expect(await handle).toBe("dismiss");
    expect(toasts()).toHaveLength(0);
  });

  it("times out, but not while hovered or focused", async () => {
    const handle = toast("Copied.");
    const node = toasts()[0]!;
    await vi.advanceTimersByTimeAsync(3000);
    node.dispatchEvent(new Event("pointerenter"));
    await vi.advanceTimersByTimeAsync(20_000);
    expect(toasts()).toHaveLength(1);
    node.dispatchEvent(new Event("pointerleave"));
    await vi.advanceTimersByTimeAsync(3100);
    expect(await handle).toBe("timeout");
  });

  it("never takes focus, and gives it back if a focused toast closes", async () => {
    const button = document.createElement("button");
    document.body.append(button);
    button.focus();
    const handle = toast("Moved to trash.", { action: { label: "Undo", onAction: vi.fn() } });
    expect(document.activeElement).toBe(button);
    const undo = toasts()[0]!.querySelector<HTMLButtonElement>(".trope-toast__action")!;
    undo.dispatchEvent(new FocusEvent("focusin", { bubbles: true, relatedTarget: button }));
    undo.focus();
    undo.click();
    expect(await handle).toBe("action");
    expect(document.activeElement).toBe(button);
  });

  it("keeps action toasts until handled, and Escape dismisses the focused one", async () => {
    const handle = toast("Archived.", { action: { label: "Undo", onAction: () => {} } });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(toasts()).toHaveLength(1);
    toasts()[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(await handle).toBe("dismiss");
  });

  it("shows at most three at once and queues the rest", async () => {
    const handles = ["a", "b", "c", "d"].map((m) => toast(m, { duration: "persistent" }));
    expect(toasts().map((t) => t.textContent?.charAt(0))).toEqual(["a", "b", "c"]);
    handles[0]!.dismiss();
    expect(toasts().map((t) => t.textContent?.charAt(0))).toEqual(["b", "c", "d"]);
  });

  it("names the close button", () => {
    toast("Hi");
    expect(toasts()[0]!.querySelector(".trope-toast__dismiss")?.getAttribute("aria-label")).toBe("Dismiss notification");
  });
});
