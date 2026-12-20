import { setupConsent } from "../src/consent";

const log = document.querySelector("#log")!;
const consent = setupConsent({
  policyHref: "#policy",
  categories: [
    { id: "essential", label: "Essential", description: "Keep you signed in and remember this choice.", required: true },
    { id: "analytics", label: "Analytics", description: "Count visits anonymously so we know what's useful." },
    { id: "marketing", label: "Marketing", description: "Measure whether our posts elsewhere bring people here." },
  ],
  onChange: (choice) => (log.textContent = `onChange: ${JSON.stringify(choice.categories)} via ${choice.source}`),
});
log.textContent = `stored: ${JSON.stringify(consent.get())}`;

document.querySelector("#settings")!.addEventListener("click", (event) => {
  event.preventDefault();
  consent.openSettings();
});
document.querySelector("#reset")!.addEventListener("click", () => consent.reset());
