import { defineBoard, defineBoardElement, type MoveTarget, type TropeBoardElement } from "../src/board";
import { pretendApi } from "./api";

type Card = {
  id: string;
  title: string;
  status: string;
  trope: string;
  owner: string;
};

const api = pretendApi<Card>([
  { id: "1", title: "Kanban board", status: "doing", trope: "board", owner: "Ana" },
  { id: "2", title: "Cookie consent", status: "done", trope: "consent", owner: "Ben" },
  { id: "3", title: "Command palette", status: "done", trope: "command", owner: "Ana" },
  { id: "4", title: "Ship server rendering", status: "todo", trope: "shell", owner: "Ben" },
  { id: "5", title: "Write board docs", status: "todo", trope: "docs", owner: "Ana" },
  { id: "6", title: "Publish to npm", status: "todo", trope: "release", owner: "Ben" },
], "id");

defineBoardElement();
const board = document.querySelector<TropeBoardElement>("#board")!;

// The page holds the data. The board gets it through `items`, and says what people did through onMove.
let cards: readonly Card[] = [];
function show(next: readonly Card[]) {
  cards = next;
  board.items = next;
}

/** The cards with one moved: a new array, in the order the board shows. */
function withMove(card: Card, to: MoveTarget): readonly Card[] {
  const others = cards.filter((c) => c.id !== card.id);
  const above = others.findIndex((c) => c.id === to.before);
  const below = others.findIndex((c) => c.id === to.after);
  const at = above >= 0 ? above + 1 : below >= 0 ? below : others.length;
  return [...others.slice(0, at), { ...card, status: to.column }, ...others.slice(at)];
}

board.config = defineBoard<Card>({
  name: { singular: "card" },
  title: "tropes roadmap",
  id: "id",
  fields: [{ key: "id" }, { key: "title" }, { key: "status" }, { key: "trope" }, { key: "owner" }],
  columns: [
    { id: "todo", label: "To do" },
    { id: "doing", label: "Doing", limit: 2 },
    { id: "done", label: "Done" },
  ],
  board: { column: "status", title: "title", meta: ["trope", "owner"] },
  search: ["title", "trope"],
  filters: ["owner"],
  onMove: async (card, to) => {
    if (card.id === "4") return { error: "Couldn't move “Ship server rendering”: the server said no." };
    const next = withMove(card, to);
    await api.replace(next);
    show(next);
  },
});

async function load(request: () => Promise<readonly Card[]>) {
  try {
    show(await request());
    board.error = undefined;
  } catch {
    board.error = "Couldn't refresh the board. Check your connection and try again.";
  }
}
void load(api.list);
document.querySelector("#refresh")!.addEventListener("click", () => load(api.list));
document.querySelector("#fail")!.addEventListener("click", () => load(() => Promise.reject(new Error("offline"))));
