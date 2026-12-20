import { attachCombobox, type Combobox } from "../form/combobox";
import type { Option } from "../form/config";
import type { ToolDefinition } from "../shared/agent";
import { el } from "../shared/dom";

export interface Command {
  /** Unique; also the value agents pass to run_command. */
  id: string;
  label: string;
  /** Other words people might search for ("settings" for "Preferences"). */
  keywords?: string[];
  /** Shown after the label, e.g. "Navigation". */
  group?: string;
  /** Shown after the label, e.g. "⌘S". Display only: binding it is up to you. */
  shortcut?: string;
  /** What the command does, for agents. Defaults to the label. */
  description?: string;
  /** Offer the command only while this returns true. */
  when?: () => boolean;
  run: () => void | Promise<void>;
}

export interface PaletteConfig {
  /** Names the dialog. Default "Command palette". */
  title?: string;
  /** The search box's visible label. Default "Search commands". */
  label?: string;
  commands: Command[] | (() => Command[]);
  /**
   * Keyboard shortcut that opens the palette: "mod+k" (default; ⌘K on Mac, Ctrl+K elsewhere), any
   * "mod+", "ctrl+", "alt+", "shift+" combination, or false for none.
   */
  hotkey?: string | false;
  /** Buttons that open the palette. They get aria-haspopup and aria-keyshortcuts. */
  triggers?: HTMLElement[];
  noResults?: string;
  results?: (n: number) => string;
}

export interface Palette {
  open(): void;
  close(): void;
  isOpen(): boolean;
  /** Remove the dialog, the hotkey and the trigger wiring. */
  destroy(): void;
}

const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function defineCommands(config: PaletteConfig): PaletteConfig {
  return config;
}

function available(config: PaletteConfig): Command[] {
  const commands = typeof config.commands === "function" ? config.commands() : config.commands;
  return commands.filter((c) => c.when?.() ?? true);
}

/**
 * Rank commands for a query: every word must appear in the label or keywords. Label matches
 * beat keyword matches, a label that starts with the query beats one with a word that does, which
 * beats a match in the middle. Ties keep the configured order.
 */
export function rankCommands(commands: Command[], query: string): Command[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return commands;
  const scored = commands.flatMap((command, index) => {
    const label = command.label.toLowerCase();
    const haystack = [label, ...(command.keywords ?? []).map((k) => k.toLowerCase()), command.group?.toLowerCase() ?? ""].join(" ");
    if (!words.every((w) => haystack.includes(w))) return [];
    const q = words.join(" ");
    const score = label.startsWith(q) ? 0 : new RegExp(`\\b${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(label) ? 1 : words.every((w) => label.includes(w)) ? 2 : 3;
    return [{ command, score, index }];
  });
  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((s) => s.command);
}

function hotkeyMatches(hotkey: string, event: KeyboardEvent): boolean {
  const parts = hotkey.toLowerCase().split("+");
  const key = parts.pop()!;
  const want = new Set(parts.map((p) => (p === "mod" ? (isMac() ? "meta" : "ctrl") : p)));
  return (
    event.key.toLowerCase() === key &&
    event.metaKey === want.has("meta") &&
    event.ctrlKey === want.has("ctrl") &&
    event.altKey === want.has("alt") &&
    event.shiftKey === want.has("shift")
  );
}

/** "mod+k" as aria-keyshortcuts wants it: "Meta+K" on Mac, "Control+K" elsewhere. */
function ariaShortcut(hotkey: string): string {
  return hotkey
    .split("+")
    .map((p) => ({ mod: isMac() ? "Meta" : "Control", ctrl: "Control", alt: "Alt", shift: "Shift", meta: "Meta" })[p.toLowerCase()] ?? p.toUpperCase())
    .join("+");
}

/**
 * A command palette in a native modal <dialog>: the browser contains focus, closes on Escape and
 * makes the page inert. Inside, a labelled combobox searches the commands; the list is always
 * shown, the best match is highlighted (so typing then Enter runs it), arrows move, and the
 * number of matches is announced. Running a command closes the palette and returns focus to what
 * had it, unless the command moved focus itself. Unstyled except trope-palette* classes.
 */
export function setupCommandPalette(config: PaletteConfig): Palette {
  const hotkey = config.hotkey ?? "mod+k";
  const title = el("h2", { className: "trope-palette__title" }, config.title ?? "Command palette");
  title.id = `trope-palette-title-${Math.random().toString(36).slice(2, 8)}`;
  const input = el("input", { type: "text", id: `${title.id}-input`, className: "trope-palette__input" });
  input.spellcheck = false;
  const label = el("label", { htmlFor: input.id, className: "trope-palette__label" }, config.label ?? "Search commands");
  const dialog = el("dialog", { className: "trope-palette" }, title, label, input);
  dialog.setAttribute("aria-labelledby", title.id);
  document.body.append(dialog);

  let commands: Command[] = [];
  let opener: HTMLElement | null = null;
  let combobox: Combobox | undefined;

  const toOption = (c: Command): Option => ({ value: c.id, label: c.label, hint: [c.group, c.shortcut].filter(Boolean).join(" · ") || undefined });

  combobox = attachCombobox({
    input,
    mode: "inline",
    labels: { noResults: config.noResults ?? "No matching commands", results: config.results ?? ((n) => `${n} ${n === 1 ? "command" : "commands"}`) },
    source: (query) => rankCommands(commands, query).map(toOption),
    onText: () => {},
    onSelect: (option) => void runCommand(option.value),
  });

  async function runCommand(id: string) {
    const command = commands.find((c) => c.id === id);
    if (!command) return;
    close();
    await command.run();
  }

  function open() {
    if (dialog.open) return;
    commands = available(config);
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    input.value = "";
    // Fill the list before showing it, so it never flashes last time's results.
    void combobox?.refresh();
    dialog.showModal();
    input.focus();
  }

  function close() {
    if (!dialog.open) return;
    dialog.close();
  }

  // "close" fires after the command has run. Put focus back where it was only if it's been lost
  // (to <body>, or left in the closed dialog), never if the command moved it on purpose.
  dialog.addEventListener("close", () => {
    const active = document.activeElement;
    const lost = !active || active === document.body || dialog.contains(active);
    if (lost && opener?.isConnected) opener.focus();
  });
  // A click on the backdrop (outside the dialog's box) closes it.
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close();
  });

  const onKey = (event: KeyboardEvent) => {
    if (hotkey && hotkeyMatches(hotkey, event)) {
      event.preventDefault();
      if (dialog.open) close();
      else open();
    }
  };
  document.addEventListener("keydown", onKey);

  const triggers = config.triggers ?? [];
  const onTrigger = () => open();
  for (const trigger of triggers) {
    trigger.setAttribute("aria-haspopup", "dialog");
    if (hotkey) trigger.setAttribute("aria-keyshortcuts", ariaShortcut(hotkey));
    trigger.addEventListener("click", onTrigger);
  }

  return {
    open,
    close,
    isOpen: () => dialog.open,
    destroy() {
      document.removeEventListener("keydown", onKey);
      for (const trigger of triggers) trigger.removeEventListener("click", onTrigger);
      combobox?.destroy();
      dialog.remove();
    },
  };
}

/**
 * The palette's commands as one tool an agent can call: `run_command`, with every available
 * command's id as an allowed value and its description in the tool's description.
 */
export function createCommandTool(config: PaletteConfig): {
  tool: () => ToolDefinition;
  call: (args: { command?: unknown }) => Promise<{ ok: true } | { ok: false; error: string }>;
} {
  return {
    tool() {
      const commands = available(config);
      return {
        name: "run_command",
        description: `Run one of this app's commands. Available now:\n${commands.map((c) => `- ${c.id}: ${c.description ?? c.label}`).join("\n")}`,
        inputSchema: {
          type: "object",
          properties: { command: { type: "string", enum: commands.map((c) => c.id), description: "The command's id." } },
          required: ["command"],
          additionalProperties: false,
        },
      };
    },
    async call(args) {
      const command = available(config).find((c) => c.id === args.command);
      if (!command) return { ok: false, error: `No available command "${String(args.command)}".` };
      await command.run();
      return { ok: true };
    },
  };
}
