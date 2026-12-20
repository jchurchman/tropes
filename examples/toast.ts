import { setupToasts, toast } from "../src/toast";

setupToasts(); // create the live regions up front so the first toast is announced
const log = document.querySelector("#log")!;
const write = (line: string) => (log.textContent = `${line}\n${log.textContent}`);
const on = (id: string, run: () => void) => document.querySelector(`#${id}`)!.addEventListener("click", run);

on("saved", async () => write(`saved → ${await toast("Saved.", { kind: "success" })}`));
on("trash", async () =>
  write(`trash → ${await toast("“Setup notes” moved to trash.", { action: { label: "Undo", onAction: () => write("undone") } })}`),
);
on("fail", async () => write(`fail → ${await toast("Couldn't reach the server. Your changes are kept.", { kind: "error" })}`));
on("many", () => ["One", "Two", "Three", "Four", "Five"].forEach((m) => void toast(`${m}.`)));
