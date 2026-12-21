import { setupConsent, type Consent } from "../src/consent";

// The page keeps the choice, here in a variable behind a pretend server. A real app might use its
// API or a cookie.
const server = { choice: null as Consent | null };
const log = document.querySelector("#log")!;

const consent = setupConsent({
  policyHref: "#policy",
  categories: [
    { id: "essential", label: "Essential", description: "Keep you signed in and remember this choice.", required: true },
    { id: "analytics", label: "Analytics", description: "Count visits anonymously so we know what's useful." },
    { id: "marketing", label: "Marketing", description: "Measure whether our posts elsewhere bring people here." },
  ],
  choice: undefined, // still loading
  onChange: (choice) => {
    server.choice = choice;
    log.textContent = `onChange: ${JSON.stringify(choice.categories)} via ${choice.source}`;
  },
});
setTimeout(() => {
  consent.choice = server.choice;
  log.textContent = `loaded: ${JSON.stringify(consent.choice)}`;
}, 300);

document.querySelector("#settings")!.addEventListener("click", (event) => {
  event.preventDefault();
  consent.openSettings();
});
document.querySelector("#reset")!.addEventListener("click", () => {
  server.choice = null;
  consent.choice = null;
});
