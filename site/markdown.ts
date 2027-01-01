import { Marked, type Token } from "marked";
import { siteHref } from "./pages";

/** GitHub's heading anchors: lowercase, punctuation dropped, spaces to hyphens. */
export function headingId(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\- ]/g, "")
    .replace(/ /g, "-");
}

const stripTags = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/gi, "");

/**
 * One doc page as HTML for the site. Drops everything up to and including the page's H1 (the
 * site shows the title as the detail heading), moves the remaining headings down one level to
 * sit under it, gives them GitHub-style ids, and points links at other docs to their pages.
 * Tags in the markdown show as text.
 */
export function renderMarkdown(markdown: string, path: string, slugsByPath: Map<string, string>): string {
  // Repeated headings get -1, -2… like on GitHub, so generated #links still land.
  const seen = new Map<string, number>();
  const uniqueId = (text: string) => {
    const id = headingId(text);
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    return n ? `${id}-${n}` : id;
  };
  const marked = new Marked({
    gfm: true,
    // Not recognizing HTML leaves it as text. Prose here says things like "a real <table>", and
    // an actual one would swallow the rest of the page.
    tokenizer: { html: () => undefined, tag: () => undefined },
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens);
        const level = Math.min(depth + 1, 6);
        return `<h${level} id="${uniqueId(stripTags(inner))}">${inner}</h${level}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const t = title ? ` title="${title}"` : "";
        return `<a href="${siteHref(href, path, slugsByPath)}"${t}>${text}</a>`;
      },
    },
  });
  const tokens = marked.lexer(markdown);
  const h1 = tokens.findIndex((t: Token) => t.type === "heading" && t.depth === 1);
  const body = h1 >= 0 ? tokens.slice(h1 + 1) : tokens;
  return marked.parser(Object.assign(body, { links: tokens.links }));
}
