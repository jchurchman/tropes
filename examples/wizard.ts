import { defineWizard, defineWizardElement, type TropeWizardElement } from "../src/wizard";

defineWizardElement();
document.querySelector<TropeWizardElement>("#join")!.config = defineWizard({
  name: "join_squadron",
  title: "Join the squadron",
  description: "Sign up a pilot for a squadron.",
  steps: [
    {
      id: "pilot",
      title: "About you",
      fields: [
        { kind: "text", name: "callsign", label: "Call sign", required: true, hint: "Try “taken” to see a server error at the end." },
        { kind: "email", name: "email", label: "Email", required: true },
        { kind: "date", name: "start", label: "Start date" },
        { kind: "number", name: "hours", label: "Flight hours", min: 0, step: 0.5 },
        { kind: "password", name: "code", label: "Hangar code", autocomplete: "new-password" },
      ],
    },
    {
      id: "craft",
      title: "Your craft",
      fields: [
        { kind: "radio", name: "faction", label: "Faction", required: true, options: ["Rebel", "Scum"] },
        { kind: "select", name: "ship", label: "Ship", required: true, options: ["X-wing", "Y-wing", "A-wing"] },
      ],
    },
    {
      id: "astromech",
      title: "Your astromech",
      description: "Rebel pilots fly with a droid.",
      showWhen: (v) => v.faction === "Rebel",
      fields: [{ kind: "text", name: "droid", label: "Droid designation", hint: "Suggested for your ship. Change it if you like." }],
      defaults: (v) => ({ droid: { "X-wing": "R2-D2", "Y-wing": "R5-K6" }[String(v.ship)] }),
    },
  ],
  format: { hours: (v) => `${v} hours` },
  onExit: () => {
    document.querySelector("#out")!.textContent = "Left the wizard.";
  },
  onSubmit: async (values) => {
    await new Promise((r) => setTimeout(r, 400));
    if (String(values.callsign).toLowerCase() === "taken") return { fieldErrors: { callsign: "That call sign is taken." } };
    document.querySelector("#out")!.textContent = JSON.stringify(values, null, 2);
  },
});
