import { createFormTool, defineForm, defineFormElement, type TropeFormElement } from "../src/form";

const project = defineForm({
  name: "add_project",
  title: "Add a project",
  description: "Add a project to the portfolio.",
  fields: [
    { type: "text", name: "name", label: "Project name", required: true, maxLength: 60 },
    { type: "url", name: "repo", label: "Repository URL", hint: "A link to the code, if it's public." },
    { type: "textarea", name: "summary", label: "Summary", required: true, hint: "One or two sentences.", maxLength: 280, rows: 3 },
    { type: "text", name: "id", label: "Project number", disabled: true, hint: "Given out when you save." },
    { type: "select", name: "lead", label: "Project lead", options: [{ value: "7", label: "Ana Ortiz" }, { value: "8", label: "Ben Okafor" }, { value: "9", label: "Cleo Park", disabled: true }] },
    { type: "radio", name: "status", label: "Status", required: true, options: ["Active", "Planning", "Paused"] },
    { type: "text", name: "pausedWhy", label: "Why is it paused?", required: true, showWhen: (v) => v.status === "Paused" },
    {
      legend: "Details",
      fields: [
        {
          type: "text",
          name: "language",
          label: "Main language",
          required: true,
          hint: "Pick a suggestion or type your own.",
          placeholder: "TypeScript",
          list: ["TypeScript", "JavaScript", "Rust", "Go", "Python", "Swift", "Kotlin", "Ruby", "Elixir", "Zig"],
        },
        { type: "checkbox", name: "platforms", label: "Platforms", options: ["Web", "iOS", "Android", "Desktop", "CLI"] },
        { type: "date", name: "started", label: "Date started", max: "2026-12-31" },
        { type: "number", name: "hours", label: "Hours spent", min: 0, max: 10000, step: 5, hint: "To the nearest 5." },
        { type: "time", name: "standup", label: "Daily check-in", min: "08:00", max: "18:00" },
        { type: "select", name: "visibility", label: "Visibility", required: true, options: ["Public", "Unlisted", "Private"] },
      ],
    },
    { type: "checkbox", name: "confirm", label: "This is my own work", required: true },
  ],
  initialValues: { id: "Not set yet", lead: "7" },
  onSubmit: async (values) => {
    await new Promise((r) => setTimeout(r, 400));
    if (values.name.toLowerCase() === "tropes") return { fieldErrors: { name: "That project is already listed." } };
    document.querySelector("#out")!.textContent = JSON.stringify(values, null, 2);
  },
  onCancel: () => history.back(),
});

defineFormElement();
document.querySelector<TropeFormElement>("#project")!.config = project;
document.querySelector("#tool")!.textContent = JSON.stringify(createFormTool(project).tool, null, 2);
