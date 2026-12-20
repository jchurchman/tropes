import { defineTable, defineTableElement, type TropeTableElement } from "../src/table";
import { projectsCollection } from "./projects";

defineTableElement();
document.querySelector<TropeTableElement>("#projects")!.config = defineTable({
  ...projectsCollection,
  columns: ["name", "status", "started", "stack"],
  sort: { key: "started", direction: "desc" },
  sortable: ["name", "status", "started"],
  pageSize: 3,
  rowHref: (id) => `./list-detail.html?project=${encodeURIComponent(id)}`,
});
