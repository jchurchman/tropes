import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { defineTabsElement, type TropeTabsElement } from ".";

beforeAll(() => defineTabsElement());
afterEach(() => document.body.replaceChildren());

function mount(html: string, config: TropeTabsElement["config"]) {
  const el = document.createElement("trope-tabs") as TropeTabsElement;
  el.innerHTML = html;
  document.body.append(el);
  el.config = config;
  return el;
}

const sections = `
  <section data-tab="Overview"><p>What it is.</p></section>
  <section><h2>Specs</h2><p>Numbers.</p></section>
  <section data-tab="History"><p>When.</p></section>`;

const key = (target: Element, k: string) => {
  const event = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe("<trope-tabs>", () => {
  it("builds a labelled tablist from data-tab attributes and headings", () => {
    const el = mount(sections, { label: "Ship views" });
    const list = el.querySelector("[role=tablist]")!;
    expect(list.getAttribute("aria-label")).toBe("Ship views");
    const tabs = [...el.querySelectorAll<HTMLElement>("[role=tab]")];
    expect(tabs.map((t) => t.textContent)).toEqual(["Overview", "Specs", "History"]);
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute("aria-controls")!)!;
      expect(panel.getAttribute("role")).toBe("tabpanel");
      expect(panel.getAttribute("aria-labelledby")).toBe(tab.id);
    }
  });

  it("has one tab stop: only the open tab is in the tab order", () => {
    const el = mount(sections, { label: "Ship views", selected: "specs" });
    const tabs = [...el.querySelectorAll<HTMLElement>("[role=tab]")];
    expect(tabs.map((t) => [t.tabIndex, t.getAttribute("aria-selected")])).toEqual([
      [-1, "false"],
      [0, "true"],
      [-1, "false"],
    ]);
    const panels = [...el.querySelectorAll<HTMLElement>("[role=tabpanel]")];
    expect(panels.map((p) => p.hidden)).toEqual([true, false, true]);
    expect(panels[1]!.tabIndex).toBe(0);
  });

  it("moves with arrows (wrapping), Home and End, opening each tab", () => {
    const el = mount(sections, { label: "Ship views" });
    const onChange = vi.fn();
    el.addEventListener("trope-tabs:change", onChange);
    const tabs = [...el.querySelectorAll<HTMLElement>("[role=tab]")];
    tabs[0]!.focus();
    expect(key(tabs[0]!, "ArrowLeft").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(tabs[2]);
    expect(el.selected).toBe("history");
    key(tabs[2]!, "ArrowRight");
    expect(document.activeElement).toBe(tabs[0]);
    key(tabs[0]!, "End");
    expect(el.selected).toBe("history");
    key(tabs[2]!, "Home");
    expect(el.selected).toBe("overview");
    expect(onChange.mock.calls.map(([e]) => e.detail.id)).toEqual(["history", "overview", "history", "overview"]);
  });

  it("manual activation: arrows move focus, Enter opens", () => {
    const el = mount(sections, { label: "Ship views", activation: "manual" });
    const tabs = [...el.querySelectorAll<HTMLElement>("[role=tab]")];
    tabs[0]!.focus();
    key(tabs[0]!, "ArrowRight");
    expect(document.activeElement).toBe(tabs[1]);
    expect(el.selected).toBe("overview");
    expect(tabs[1]!.tabIndex).toBe(0);
    key(tabs[1]!, "Enter");
    expect(el.selected).toBe("specs");
  });

  it("vertical tablists use up and down", () => {
    const el = mount(sections, { label: "Ship views", orientation: "vertical" });
    expect(el.querySelector("[role=tablist]")?.getAttribute("aria-orientation")).toBe("vertical");
    const tabs = [...el.querySelectorAll<HTMLElement>("[role=tab]")];
    tabs[0]!.focus();
    key(tabs[0]!, "ArrowDown");
    expect(el.selected).toBe("specs");
    expect(key(tabs[1]!, "ArrowRight").defaultPrevented).toBe(false);
  });

  it("renders configured tabs lazily and gives sections back on removal", () => {
    const content = vi.fn(() => "Loaded");
    const el = mount("", { label: "Views", tabs: [{ id: "a", label: "A", content: "First" }, { id: "b", label: "B", content }] });
    expect(content).not.toHaveBeenCalled();
    el.selected = "b";
    expect(content).toHaveBeenCalledOnce();

    const plain = mount(sections, { label: "Ship views" });
    // Every authored section is inside a panel straight away, even unopened ones.
    expect([...plain.children].map((c) => c.className)).toEqual(["trope-tabs"]);
    plain.remove();
    expect([...plain.children].map((c) => c.tagName)).toEqual(["SECTION", "SECTION", "SECTION"]);
  });
});
