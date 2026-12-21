import { defineBoard, defineBoardElement, type TropeBoardElement } from "../src/board";

interface Card {
  id: string;
  title: string;
  status: string;
  trope: string;
}

const cards: Card[] = [
  { id: "1", title: "Kanban board", status: "doing", trope: "board" },
  { id: "2", title: "Cookie consent", status: "done", trope: "consent" },
  { id: "3", title: "Command palette", status: "done", trope: "command" },
  { id: "4", title: "Ship tabs", status: "todo", trope: "tabs" },
  { id: "5", title: "Write board docs", status: "todo", trope: "docs" },
  { id: "6", title: "Publish to npm", status: "todo", trope: "release" },
];

defineBoardElement();
document.querySelector<TropeBoardElement>("#board")!.config = defineBoard<Card>({
  name: { singular: "card" },
  title: "tropes roadmap",
  items: cards,
  id: "id",
  fields: [{ key: "id" }, { key: "title" }, { key: "status" }, { key: "trope", label: "Trope" }],
  columns: [
    { id: "todo", label: "To do" },
    { id: "doing", label: "Doing", limit: 2 },
    { id: "done", label: "Done" },
  ],
  board: { column: "status", title: "title", meta: ["trope"] },
  onMove: async (card, to) => {
    await new Promise((r) => setTimeout(r, 300));
    if (card.id === "4") return { error: "Couldn't move “Ship tabs”: the server said no." };
    card.status = to.column;
  },
});
