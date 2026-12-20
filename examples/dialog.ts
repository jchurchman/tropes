import { alert, confirm, prompt } from "../src/dialog";

const log = document.querySelector("#log")!;
const write = (line: string) => (log.textContent = `${line}\n${log.textContent}`);
const on = (id: string, run: () => Promise<unknown>) =>
  document.querySelector(`#${id}`)!.addEventListener("click", async () => write(`${id} → ${JSON.stringify(await run())}`));

on("confirm", () => confirm({ title: "Publish this project?", message: "It will appear on the portfolio page." }));
on("delete", () =>
  confirm({
    title: "Delete “Setup notes”?",
    message: "This can't be undone.",
    confirmLabel: "Delete",
    destructive: true,
  }),
);
on("alert", () => alert({ title: "Saved", message: "Your changes are live." }));
on("prompt", () =>
  prompt({
    title: "Rename project",
    label: "Project name",
    defaultValue: "tropes",
    validate: (v) => (v.trim().length < 3 ? "Use at least 3 characters." : undefined),
    submitLabel: "Rename",
  }),
);
