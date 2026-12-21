import {
  createAgentTools,
  defineListDetailElement,
  type TropeListDetailElement,
} from "../src/list-detail";
import { pretendApi } from "./api";
import { projects as seed, projectsConfig, type Project } from "./projects";

defineListDetailElement();
const element = document.querySelector<TropeListDetailElement>("#projects")!;

// The page holds the data: it loads and saves it, and passes each new array to the element.
const api = pretendApi<Project>(seed, "slug");
let projects: readonly Project[] = [];
function show(next: readonly Project[]) {
  projects = next;
  element.items = next;
}

element.config = {
  ...projectsConfig,
  items: undefined,
  onNavigate: (href) => {
    history.pushState(null, "", href);
    showOpenItem();
  },
  edit: {
    onSave: async (project, values) => {
      if (String(values.name).trim().toLowerCase() === "taken") return { fieldErrors: { name: "That name is taken." } };
      const saved = await api.save({ ...project, ...values } as Project);
      show(projects.map((p) => (p.slug === saved.slug ? saved : p)));
    },
  },
};

// The page owns the URL too: it says which item is open, on load and on Back and Forward.
function showOpenItem() {
  element.openId = new URL(location.href).searchParams.get("project");
}
addEventListener("popstate", showOpenItem);
showOpenItem();

api.list().then(show, () => (element.error = "Couldn't load projects."));

// The agent surface, shown on the page. In a real app you'd serve these from an MCP server or
// an API route instead.
const agent = createAgentTools({ ...projectsConfig, items: () => projects });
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
