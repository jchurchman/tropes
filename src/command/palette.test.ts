import { afterEach, describe, expect, it, vi } from "vitest";
import { createCommandTool, rankCommands, setupCommandPalette, type Command, type Palette } from ".";

const commands = (run = vi.fn()): Command[] => [
  { id: "new-project", label: "New project", group: "Projects", shortcut: "N", run },
  { id: "open-settings", label: "Open settings", keywords: ["preferences"], run },
  { id: "toggle-theme", label: "Toggle dark mode", keywords: ["theme"], run },
  { id: "delete", label: "Delete project", when: () => false, run },
];

let palette: Palette | undefined;
afterEach(() => {
  palette?.destroy();
  palette = undefined;
  document.body.replaceChildren();
});

const input = () => document.querySelector<HTMLInputElement>(".trope-palette input")!;
const active = () => document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.firstChild?.textContent;
const typeIn = async (text: string) => {
  input().value = text;
  input().dispatchEvent(new Event("input"));
  await vi.waitFor(() => expect(document.querySelector(".trope-combobox__status")?.textContent).not.toBe(""));
  await new Promise((r) => setTimeout(r, 5));
};
const key = (k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true, ...init });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
};

describe("rankCommands", () => {
  it("needs every word, and ranks label starts over word starts over the rest", () => {
    const list = commands();
    expect(rankCommands(list, "pro").map((c) => c.id)).toEqual(["new-project", "delete"]);
    expect(rankCommands(list, "preferences").map((c) => c.id)).toEqual(["open-settings"]);
    expect(rankCommands(list, "new pro").map((c) => c.id)).toEqual(["new-project"]);
    expect(rankCommands(list, "Dark").map((c) => c.id)).toEqual(["toggle-theme"]);
  });
});

describe("command palette", () => {
  it("opens with the hotkey into a labelled modal dialog with the search focused", () => {
    palette = setupCommandPalette({ commands: commands(), hotkey: "ctrl+k" });
    expect(key("k", { ctrlKey: true }).defaultPrevented).toBe(true);
    const dialog = document.querySelector("dialog.trope-palette")!;
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe("Command palette");
    expect(document.activeElement).toBe(input());
    expect(input().labels?.[0]?.textContent).toBe("Search commands");
    expect(input().getAttribute("role")).toBe("combobox");
    expect(input().getAttribute("aria-expanded")).toBe("true");
  });

  it("lists only available commands and highlights the best match, so Enter runs it", async () => {
    const run = vi.fn();
    palette = setupCommandPalette({ commands: commands(run), hotkey: false });
    palette.open();
    await typeIn("");
    expect([...document.querySelectorAll(".trope-combobox__option")].map((o) => o.textContent)).toEqual([
      "New project Projects · N",
      "Open settings",
      "Toggle dark mode",
    ]);
    await typeIn("sett");
    expect(active()).toBe("Open settings");
    expect(document.querySelector(".trope-combobox__status")?.textContent).toBe("1 command");
    key("Enter");
    await vi.waitFor(() => expect(run).toHaveBeenCalledOnce());
    expect(palette.isOpen()).toBe(false);
  });

  it("moves with the arrows and leaves Escape to the dialog", async () => {
    palette = setupCommandPalette({ commands: commands(), hotkey: false });
    palette.open();
    await typeIn("");
    key("ArrowDown");
    expect(active()).toBe("Open settings");
    expect(key("Escape").defaultPrevented).toBe(false); // the native dialog closes on it
  });

  it("sets up trigger buttons with aria-haspopup and the shortcut", () => {
    const trigger = document.createElement("button");
    document.body.append(trigger);
    palette = setupCommandPalette({ commands: commands(), hotkey: "ctrl+k", triggers: [trigger] });
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-keyshortcuts")).toBe("Control+K");
    trigger.click();
    expect(palette.isOpen()).toBe(true);
  });
});

describe("createCommandTool", () => {
  it("offers available commands as one run_command tool", async () => {
    const run = vi.fn();
    const agent = createCommandTool({ commands: commands(run) });
    const tool = agent.tool();
    expect(tool.name).toBe("run_command");
    expect((tool.inputSchema as any).properties.command.enum).toEqual(["new-project", "open-settings", "toggle-theme"]);
    expect(tool.description).toContain("- open-settings: Open settings");
    expect(await agent.call({ command: "toggle-theme" })).toEqual({ ok: true });
    expect(run).toHaveBeenCalledOnce();
    expect(await agent.call({ command: "delete" })).toEqual({ ok: false, error: 'No available command "delete".' });
  });
});
