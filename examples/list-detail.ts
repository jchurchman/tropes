import {
  createAgentTools,
  defineListDetailElement,
  type TropeListDetailElement,
} from "../src/list-detail";
import { projectsConfig } from "./projects";

defineListDetailElement();
document.querySelector<TropeListDetailElement>("#projects")!.config = {
  ...projectsConfig,
  // tropes doesn't store anything: onSave is where you'd call your API. Here it edits the array.
  edit: {
    onSave: async (project, values) => {
      await new Promise((r) => setTimeout(r, 300));
      if (String(values.name).trim().toLowerCase() === "taken") return { fieldErrors: { name: "That name is taken." } };
      return { item: { ...project, ...values } as typeof project };
    },
  },
};

// The agent surface, shown on the page. In a real app you'd serve these from an MCP server or
// an API route instead.
const agent = createAgentTools(projectsConfig);
document.querySelector("#tools")!.textContent = JSON.stringify(agent.tools, null, 2);

const form = document.querySelector<HTMLFormElement>("#try")!;
const toolSelect = form.elements.namedItem("tool") as HTMLSelectElement;
const argsInput = form.elements.namedItem("args") as HTMLInputElement;
const result = document.querySelector("#result")!;
toolSelect.append(...agent.tools.map((t) => new Option(t.name, t.name)));
toolSelect.addEventListener("change", () => {
  argsInput.value = toolSelect.value.startsWith("get_") ? '{"id":"tropes"}' : '{"stack":"TypeScript"}';
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const args = JSON.parse(argsInput.value || "{}");
    result.textContent = JSON.stringify(await agent.call(toolSelect.value, args), null, 2);
  } catch (error) {
    result.textContent = String(error);
  }
});
