import { afterEach, describe, expect, it } from "vitest";
import { confirm, openDialog, prompt } from ".";

const current = () => document.querySelector("dialog")!;
const button = (label: string) =>
  [...current().querySelectorAll("button")].find((b) => b.textContent === label)!;

afterEach(() => document.body.replaceChildren());

describe("openDialog", () => {
  it("opens a labelled, described modal and resolves with the chosen action", async () => {
    const result = openDialog({
      title: "Pick one",
      body: "Choose a ship.",
      actions: [
        { label: "X-wing", value: "x" },
        { label: "Y-wing", value: "y", variant: "primary" },
      ],
    });
    const dialog = current();
    expect(dialog.open).toBe(true);
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe("Pick one");
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("Choose a ship.");
    button("X-wing").click();
    expect(await result).toBe("x");
    expect(document.querySelector("dialog")).toBeNull();
  });

  it("returns focus to whatever opened it", async () => {
    const opener = document.createElement("button");
    document.body.append(opener);
    opener.focus();
    const result = openDialog({ title: "Hi", actions: [{ label: "Close", value: 1 }, { label: "OK", value: 2, variant: "primary" }] });
    button("Close").click();
    await result;
    expect(document.activeElement).toBe(opener);
  });

  it("ignores Escape unless a dismissValue is given", async () => {
    openDialog({ title: "Stuck", actions: [{ label: "OK", value: 1 }] });
    const cancel = new Event("cancel", { cancelable: true });
    current().dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
  });

  it("closes on a backdrop click, but not a click on its own padding", async () => {
    const result = openDialog({ title: "Bye", dismissValue: "dismissed", actions: [{ label: "OK", value: "ok" }] });
    current().getBoundingClientRect = () => new DOMRect(100, 100, 200, 100);
    current().dispatchEvent(new MouseEvent("click", { clientX: 150, clientY: 150, bubbles: true }));
    expect(current().open).toBe(true);
    current().dispatchEvent(new MouseEvent("click", { clientX: 20, clientY: 20, bubbles: true }));
    expect(await result).toBe("dismissed");
  });
});

describe("confirm", () => {
  it("focuses Cancel and marks the danger button for destructive confirms", () => {
    void confirm({ title: "Delete?", destructive: true, confirmLabel: "Delete" });
    expect(button("Cancel").hasAttribute("autofocus")).toBe(true);
    expect(button("Delete").dataset.variant).toBe("danger");
  });

  it("resolves false on Cancel", async () => {
    const result = confirm({ title: "Sure?" });
    expect(button("OK").type).toBe("submit");
    expect(button("Cancel").type).toBe("button");
    button("Cancel").click();
    expect(await result).toBe(false);
  });
});

describe("prompt", () => {
  it("labels the input, focuses it, and blocks submit while invalid", () => {
    void prompt({ title: "Rename", label: "Name", validate: (v) => (v ? undefined : "Name is required.") });
    const input = current().querySelector("input")!;
    expect(current().querySelector(`label[for="${input.id}"]`)?.textContent).toBe("Name");
    expect(input.hasAttribute("autofocus")).toBe(true);
    const submit = new Event("submit", { cancelable: true });
    current().querySelector("form")!.dispatchEvent(submit);
    expect(submit.defaultPrevented).toBe(true);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("Name is required.");
  });

  it("resolves null on Cancel", async () => {
    const result = prompt({ title: "Rename", label: "Name", defaultValue: "tropes" });
    button("Cancel").click();
    expect(await result).toBeNull();
  });
});
