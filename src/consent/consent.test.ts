import { afterEach, describe, expect, it, vi } from "vitest";
import { setupConsent, type Consent, type ConsentConfig, type ConsentController } from ".";

const chosen = (patch: Partial<Consent> = {}): Consent => ({
  version: "1",
  given: "",
  source: "accept-all",
  categories: { essential: true, analytics: true },
  ...patch,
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

const banner = () => document.querySelector<HTMLElement>(".trope-consent")!;
const button = (text: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === text)!;

describe("cookie consent", () => {
  it("asks first, in a labelled region at the start of the page, without taking focus", () => {
    document.body.innerHTML = "<main><button id=page>Page</button></main>";
    document.querySelector<HTMLButtonElement>("#page")!.focus();
    consent = setupConsent({ categories, choice: null });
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
    const onChange = vi.fn();
    consent = setupConsent({ categories, choice: null, onChange });
    button("Reject additional cookies").click();
    expect(consent.choice).toMatchObject({ source: "reject-all", categories: { essential: true, analytics: false, marketing: false } });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(consent.choice);
    const confirmation = document.querySelector(".trope-consent__confirmation")!;
    expect(confirmation.textContent).toBe("You've rejected additional cookies. You can change your cookie settings at any time.");
    expect(document.activeElement).toBe(confirmation);
    button("Hide this message").click();
    expect(document.querySelector<HTMLElement>(".trope-consent")!.hidden).toBe(true);
  });

  it("doesn't ask again once chosen, but does when the version changes", () => {
    consent = setupConsent({ categories, choice: chosen() });
    expect(banner().hidden).toBe(true);
    expect(consent.has("analytics")).toBe(true);
    consent.destroy();
    consent = setupConsent({ categories, choice: chosen(), version: "2" });
    expect(banner().hidden).toBe(false);
    expect(consent.has("analytics")).toBe(false);
  });

  it("lets people choose per category in a modal dialog, with essential shown as always on", () => {
    consent = setupConsent({ categories, choice: null });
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
    expect(consent.choice).toMatchObject({ source: "choose", categories: { essential: true, analytics: true, marketing: false } });
    expect(document.querySelector(".trope-consent__confirmation")?.textContent).toContain("Your cookie settings were saved.");
  });

  describe("with a Global Privacy Control signal", () => {
    const setGpc = () => ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl = true);

    it("reports a rejection and doesn't show the banner", async () => {
      setGpc();
      const onChange = vi.fn();
      consent = setupConsent({ categories, choice: null, onChange });
      expect(consent.choice).toMatchObject({ source: "gpc", categories: { analytics: false, marketing: false } });
      expect(banner().hidden).toBe(true);
      expect(onChange).not.toHaveBeenCalled(); // so onChange can use what setupConsent returns
      await Promise.resolve();
      expect(onChange).toHaveBeenCalledExactlyOnceWith(consent.choice);
    });

    it("waits until the app knows there's no choice yet", async () => {
      setGpc();
      const onChange = vi.fn();
      consent = setupConsent({ categories, choice: undefined, onChange });
      consent.choice = chosen();
      await Promise.resolve();
      expect(onChange).not.toHaveBeenCalled();
      expect(consent.has("analytics")).toBe(true);
    });

    it("reports it once, so an app that clears the choice when saving fails doesn't loop", async () => {
      setGpc();
      const onChange = vi.fn(() => void (consent!.choice = null));
      consent = setupConsent({ categories, choice: null, onChange });
      await new Promise((r) => setTimeout(r));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(banner().hidden).toBe(true);
      expect(consent.has("analytics")).toBe(false);
    });
  });

  describe("when the app owns the choice", () => {
    it("never touches browser storage", () => {
      const spies = [vi.spyOn(Storage.prototype, "getItem"), vi.spyOn(Storage.prototype, "setItem")];
      consent = setupConsent({ categories, choice: null });
      button("Accept additional cookies").click();
      for (const spy of spies) expect(spy).not.toHaveBeenCalled();
      vi.restoreAllMocks();
    });

    it("stays hidden while the choice is loading, with optional cookies off", () => {
      consent = setupConsent({ categories, choice: undefined });
      expect(banner().hidden).toBe(true);
      expect(consent.has("analytics")).toBe(false);
      consent.choice = null;
      expect(banner().hidden).toBe(false);
    });

    it("never asks when a saved choice arrives", () => {
      const onChange = vi.fn();
      consent = setupConsent({ categories, choice: undefined, onChange });
      consent.choice = chosen();
      expect(banner().hidden).toBe(true);
      expect(consent.has("analytics")).toBe(true);
      expect(onChange).not.toHaveBeenCalled(); // the app already knows
    });

    it("keeps the confirmation when the saved copy comes back", () => {
      consent = setupConsent({ categories, choice: null });
      button("Accept additional cookies").click();
      consent.choice = { ...consent.choice! };
      expect(banner().hidden).toBe(false);
      expect(document.activeElement?.className).toBe("trope-consent__confirmation");
    });

    it("asks again when the choice is set to null, without redrawing a banner already there", () => {
      consent = setupConsent({ categories, choice: chosen() });
      consent.choice = null;
      expect(consent.has("analytics")).toBe(false);
      const accept = button("Accept additional cookies");
      accept.focus();
      consent.choice = null;
      expect(document.activeElement).toBe(accept);
    });

    it("keeps focus in the banner when the choice is cleared from the confirmation", () => {
      consent = setupConsent({ categories, choice: null });
      button("Accept additional cookies").click();
      consent.choice = null;
      expect(document.activeElement?.className).toBe("trope-consent__heading");
    });
  });
});
