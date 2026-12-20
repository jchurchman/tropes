import { afterEach, describe, expect, it, vi } from "vitest";
import { setupConsent, type Consent, type ConsentConfig, type ConsentController, type ConsentStorage } from ".";

const memory = (initial: Consent | null = null): ConsentStorage & { value: Consent | null } => ({
  value: initial,
  get() {
    return this.value;
  },
  set(c) {
    this.value = c;
  },
  clear() {
    this.value = null;
  },
});

const categories: ConsentConfig["categories"] = [
  { id: "essential", label: "Essential", description: "Keep you signed in.", required: true },
  { id: "analytics", label: "Analytics", description: "Count visits anonymously." },
  { id: "marketing", label: "Marketing", description: "Show relevant ads." },
];

let consent: ConsentController | undefined;
afterEach(() => {
  consent?.destroy();
  consent = undefined;
  document.body.replaceChildren();
  delete (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl;
});

const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;

describe("cookie consent", () => {
  it("asks first, in a labelled region at the start of the page, without taking focus", () => {
    document.body.innerHTML = "<main><button id=page>Page</button></main>";
    document.querySelector<HTMLButtonElement>("#page")!.focus();
    consent = setupConsent({ categories, storage: memory() });
    const region = document.body.firstElementChild!;
    expect(region.getAttribute("aria-label")).toBe("Cookie consent");
    expect(region.querySelector("h2")?.textContent).toBe("Cookies on this site");
    expect([...region.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Accept additional cookies",
      "Reject additional cookies",
      "Choose which cookies",
    ]);
    expect(document.activeElement?.id).toBe("page");
    expect(consent.has("analytics")).toBe(false); // nothing optional until someone says yes
    expect(consent.has("essential")).toBe(true);
  });

  it("records a rejection, tells onChange, and focuses a confirmation that can be hidden", () => {
    const storage = memory();
    const onChange = vi.fn();
    consent = setupConsent({ categories, storage, onChange });
    button("Reject additional cookies").click();
    expect(storage.value).toMatchObject({ source: "reject-all", categories: { essential: true, analytics: false, marketing: false } });
    expect(onChange).toHaveBeenCalledWith(storage.value);
    const confirmation = document.querySelector(".trope-consent__confirmation")!;
    expect(confirmation.textContent).toBe("You've rejected additional cookies. You can change your cookie settings at any time.");
    expect(document.activeElement).toBe(confirmation);
    button("Hide this message").click();
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(true);
  });

  it("doesn't ask again once chosen, but does when the version changes", () => {
    const storage = memory({ version: "1", given: "", source: "accept-all", categories: { essential: true, analytics: true } });
    consent = setupConsent({ categories, storage });
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(true);
    expect(consent.has("analytics")).toBe(true);
    consent.destroy();
    consent = setupConsent({ categories, storage, version: "2" });
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(false);
    expect(consent.has("analytics")).toBe(false);
  });

  it("lets people choose per category in a modal dialog, with essential shown as always on", () => {
    const storage = memory();
    consent = setupConsent({ categories, storage });
    button("Choose which cookies").click();
    const dialog = document.querySelector("dialog")!;
    expect(dialog.open).toBe(true);
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe("Cookie settings");
    const boxes = [...dialog.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];
    expect(boxes.map((b) => [b.name, b.checked, b.disabled])).toEqual([
      ["essential", true, true],
      ["analytics", false, false],
      ["marketing", false, false],
    ]);
    expect(document.activeElement).toBe(boxes[1]); // the first one that can change
    const described = (b: HTMLInputElement) => b.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described(boxes[0]!)).toEqual(["Keep you signed in.", "Always on"]);
    boxes[1]!.checked = true;
    dialog.close("save");
    expect(storage.value).toMatchObject({ source: "choose", categories: { essential: true, analytics: true, marketing: false } });
    expect(document.querySelector(".trope-consent__confirmation")?.textContent).toContain("Your cookie settings were saved.");
  });

  it("treats a Global Privacy Control signal as a rejection and doesn't show the banner", () => {
    (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl = true;
    const storage = memory();
    consent = setupConsent({ categories, storage });
    expect(storage.value).toMatchObject({ source: "gpc", categories: { analytics: false, marketing: false } });
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(true);
  });

  it("reset forgets the choice and asks again", () => {
    const storage = memory({ version: "1", given: "", source: "accept-all", categories: { analytics: true } });
    consent = setupConsent({ categories, storage });
    consent.reset();
    expect(storage.value).toBeNull();
    expect(consent.has("analytics")).toBe(false);
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(false);
  });
});
