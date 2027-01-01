import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { renderMarkdown } from "./markdown";

function render(markdown: string, path = "docs/x.md") {
  const div = document.createElement("div");
  div.innerHTML = renderMarkdown(markdown, path, new Map());
  return div;
}

test("tags written in the markdown show as text", () => {
  const page = render("# Page\n\n## Table: what it adds over <table>\n\nA real <dialog> with *care*.\n\n<section>\n\nEnd");
  expect(page.querySelector("h3")!.textContent).toBe("Table: what it adds over <table>");
  expect(page.querySelector("h3")!.id).toBe("table-what-it-adds-over-table");
  expect(page.querySelector("p")!.textContent).toBe("A real <dialog> with care.");
  expect(page.querySelector("em")!.textContent).toBe("care");
  expect(page.querySelector("table, dialog, section")).toBeNull();
});

test("markdown's own links and code still work", () => {
  const page = render("# Page\n\n<https://example.com/a> and `<table>`");
  expect(page.querySelector("a")!.getAttribute("href")).toBe("https://example.com/a");
  expect(page.querySelector("code")!.textContent).toBe("<table>");
});

test("no docs page puts anything inside a heading but its text", () => {
  for (const path of ["README.md", ...globSync("docs/**/*.md")]) {
    const page = render(readFileSync(path, "utf8"), path);
    expect(page.querySelectorAll(":is(h2, h3, h4, h5, h6) :is(p, ul, table, pre, h2, h3, h4, h5, h6)").length, path).toBe(0);
    expect(page.querySelector("dialog, section, main, [class^=trope]"), path).toBeNull();
  }
});
