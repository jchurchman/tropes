// Placeholder portfolio data for the example. Swap in real write-ups when the portfolio site exists.
import { defineListDetail, type CollectionConfig } from "../src/list-detail";

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  status: "active" | "planning" | "paused";
  started: string;
  stack: string[];
  repo?: string;
};

export const projects: Project[] = [
  {
    slug: "tropes",
    name: "tropes",
    tagline: "Config-driven UI flows as Web Components, for people and agents.",
    description:
      "Reusable flows — auth, list → detail — that you configure instead of rebuilding. Each module has a headless core, swappable renderers, and an agent surface generated from the same config.\n\nYes, this list is rendered by it.",
    status: "active",
    started: "2026-12-20",
    stack: ["TypeScript", "Web Components"],
  },
  {
    slug: "xwa-squad-builder",
    name: "XWA Squad Builder",
    tagline: "A squad builder for X-Wing.",
    description: "Pick a faction, pick ships and pilots, stay under the points limit.",
    status: "active",
    started: "2026-01-01",
    stack: ["TypeScript"],
  },
  {
    slug: "pious-guy-puzzle",
    name: "Pious Guy Puzzle",
    tagline: "A pixel-art puzzle game drawn on canvas.",
    description: "Placeholder write-up.",
    status: "active",
    started: "2026-01-01",
    stack: ["TypeScript", "Canvas"],
  },
  {
    slug: "adjunct-brewing",
    name: "Adjunct Brewing",
    tagline: "Personal and portfolio site.",
    description: "The site this list will eventually live on.",
    status: "planning",
    started: "2026-12-20",
    stack: ["Web"],
  },
  {
    slug: "setup-notes",
    name: "Setup notes",
    tagline: "Notes on how my machine and tools are set up.",
    description: "Placeholder write-up.",
    status: "paused",
    started: "2026-01-01",
    stack: ["Markdown"],
  },
];

/** The collection itself, shared by the list-detail and table examples. */
export const projectsCollection: CollectionConfig<Project> = {
  name: { singular: "project" },
  description: "Software projects in Joe's portfolio.",
  items: async () => {
    await new Promise((r) => setTimeout(r, 300)); // pretend it's a fetch
    return projects;
  },
  id: "slug",
  fields: [
    { key: "slug", label: "ID" },
    { key: "name", label: "Name" },
    { key: "tagline", label: "Summary" },
    { key: "description", type: "longtext", description: "A longer write-up of the project." },
    {
      key: "status",
      options: [
        { value: "planning", label: "Planning" },
        { value: "active", label: "Active" },
        { value: "paused", label: "On hold" },
      ],
    },
    { key: "started", type: "date", description: "When work began (YYYY-MM-DD)." },
    { key: "stack", type: "tags", description: "Main languages and technologies." },
    { key: "repo", label: "Repository", type: "url" },
  ],
  search: ["name", "tagline", "description"],
  filters: ["status", "stack"],
};

export const projectsConfig = defineListDetail<Project>({
  ...projectsCollection,
  list: {
    title: "name",
    subtitle: "tagline",
    meta: ["status", "stack"],
    sort: { key: "started", direction: "desc" },
  },
  detail: { fields: ["tagline", "description", "status", "started", "stack", "repo"] },
  itemHref: (id) => (id ? `?project=${encodeURIComponent(id)}` : location.pathname),
});
