import "../src/shell/current.css";
import { setupCommandPalette } from "../src/command";
import { defineShell, defineShellElement, llmsTxt, type TropeShellElement } from "../src/shell";

const site = defineShell({
  brand: { label: "tropes", href: "./index.html" },
  description: "Config-driven UI flows as Web Components, for people and agents.",
  nav: [
    { label: "Examples", href: "./index.html", description: "Every trope's demo page." },
    { label: "Shell", href: "./shell.html", description: "This page." },
    { label: "List → detail", href: "./list-detail.html" },
  ],
  sidebar: [
    {
      label: "Flows",
      links: [
        { label: "Auth", href: "./auth.html", description: "Sign-in, sign-up and reset forms." },
        { label: "List → detail", href: "./list-detail.html" },
      ],
    },
  ],
  footer: { note: "Built with tropes." },
});

defineShellElement();
document.querySelector<TropeShellElement>("#shell")!.config = site;
document.querySelector("#llms")!.textContent = llmsTxt(site, location.href);

// The header's buttons belong to the page, so it wires them up and changes them as it likes.
const session = document.querySelector<HTMLButtonElement>("#session")!;
const toggleSession = () => (session.textContent = session.textContent === "Sign out" ? "Sign in" : "Sign out");
session.addEventListener("click", toggleSession);

setupCommandPalette({
  triggers: [document.querySelector<HTMLButtonElement>("#open-palette")!],
  commands: [
    ...site.nav.map(({ label, href }) => ({ id: href, label: `Go to ${label}`, run: () => location.assign(href) })),
    { id: "session", label: "Sign in or out", run: () => void toggleSession() },
  ],
});
