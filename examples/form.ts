import { createFormTool, defineForm, defineFormElement, type TropeFormElement } from "../src/form";

const languages = ["TypeScript", "JavaScript", "Rust", "Go", "Python", "Swift", "Kotlin", "Ruby", "Elixir", "Zig"];

const people = [
  { value: "7", label: "Ana Ortiz" },
  { value: "8", label: "Ben Okafor" },
  { value: "9", label: "Cleo Park" },
];
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

const project = defineForm({
  name: "add_project",
  title: "Add a project",
  description: "Add a project to the portfolio.",
  fields: [
    { kind: "text", name: "name", label: "Project name", required: true, maxLength: 60 },
    { kind: "url", name: "repo", label: "Repository URL", hint: "A link to the code, if it's public." },
    { kind: "textarea", name: "summary", label: "Summary", required: true, hint: "One or two sentences.", maxLength: 280, rows: 3 },
    {
      kind: "combobox",
      name: "lead",
      label: "Project lead",
      hint: "Starts as a stored id, “7”, until the pretend server says who that is.",
      options: async (query) => {
        await pause(120);
        return people.filter((p) => p.label.toLowerCase().includes(query.trim().toLowerCase()));
      },
      labelFor: async (id) => {
        await pause(1000);
        return people.find((p) => p.value === id)?.label;
      },
    },
    { kind: "radio", name: "status", label: "Status", required: true, options: ["Active", "Planning", "Paused"] },
    { kind: "text", name: "pausedWhy", label: "Why is it paused?", required: true, showWhen: (v) => v.status === "Paused" },
    {
      group: "Details",
      fields: [
        {
          kind: "combobox",
          name: "language",
          label: "Main language",
          required: true,
          hint: "Start typing, then use the arrow keys.",
          // Pretend this asks a server.
          options: async (query) => {
            await new Promise((r) => setTimeout(r, 120));
            const q = query.trim().toLowerCase();
            return languages.filter((l) => l.toLowerCase().includes(q)).map((l) => ({ value: l.toLowerCase(), label: l }));
          },
        },
        { kind: "checkboxes", name: "platforms", label: "Platforms", options: ["Web", "iOS", "Android", "Desktop", "CLI"] },
        { kind: "date", name: "started", label: "Date started", max: "2026-12-31" },
        { kind: "number", name: "hours", label: "Hours spent", min: 0, max: 10000, hint: "A rough guess is fine." },
        { kind: "select", name: "visibility", label: "Visibility", required: true, options: ["Public", "Unlisted", "Private"] },
      ],
    },
    { kind: "checkbox", name: "confirm", label: "This is my own work", required: true },
  ],
  initialValues: { lead: "7" },
  onSubmit: async (values) => {
    await new Promise((r) => setTimeout(r, 400));
    if (String(values.name).toLowerCase() === "tropes") return { fieldErrors: { name: "That project is already listed." } };
    document.querySelector("#out")!.textContent = JSON.stringify(values, null, 2);
  },
  onCancel: () => history.back(),
});

defineFormElement();
document.querySelector<TropeFormElement>("#project")!.config = project;
document.querySelector("#tool")!.textContent = JSON.stringify(createFormTool(project).tool, null, 2);
