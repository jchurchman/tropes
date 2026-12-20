import { createCommandTool, setupCommandPalette, type Command } from "../src/command";
import { toast } from "../src/toast";

const commands: Command[] = [
  { id: "go-form", label: "Go to form example", group: "Examples", run: () => location.assign("./form.html") },
  { id: "go-wizard", label: "Go to wizard example", group: "Examples", run: () => location.assign("./wizard.html") },
  { id: "toggle-theme", label: "Toggle dark mode", keywords: ["theme", "appearance"], run: () => void document.body.classList.toggle("dark") },
  { id: "search", label: "Search the docs", shortcut: "/", run: () => document.querySelector<HTMLInputElement>("#search")!.focus() },
  { id: "hello", label: "Say hello", keywords: ["toast"], run: () => void toast("Hello from the command palette.") },
];

setupCommandPalette({ commands, triggers: [document.querySelector<HTMLButtonElement>("#open-palette")!] });
console.log("run_command tool:", createCommandTool({ commands }).tool());
