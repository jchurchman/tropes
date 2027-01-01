import type { ResolvedCollection, ResolvedField } from "./collection";
import { el } from "./dom";
import { drawing } from "./drawing";
import { formatDate } from "./format";
import { optionLabel } from "./options";

/** Several fields' values, each in an element with its `data-field`. Empty values are left out. */
export function renderFields<Item>(
  resolved: ResolvedCollection<Item>,
  keys: readonly string[],
  item: Item,
  title: string,
  tag: "div" | "span",
): HTMLElement[] {
  return keys.flatMap((key) => {
    const value = renderValue(resolved.field(key), item, title);
    if (!value) return [];
    const wrapper = el(tag, {}, value);
    wrapper.dataset.field = key;
    return [wrapper];
  });
}

/** Render one field value as HTML, by its type. Returns null for empty values. */
export function renderValue<Item>(field: ResolvedField<Item>, item: Item, title: string): Node | null {
  const value = field.read(item);
  if (value === undefined || value === null || value === "") return null;
  if (Array.isArray(value) && value.length === 0) return null;
  if (field.render) {
    const drawn = field.render(value, item);
    return typeof drawn === "string" ? document.createTextNode(drawn) : drawn;
  }

  if (field.options && !Array.isArray(value)) return document.createTextNode(optionLabel(field.options, value));

  switch (field.options ? "tags" : field.type) {
    case "longtext":
      return el(
        "div",
        { className: "trope-value__longtext" },
        ...String(value)
          .split(/\n\s*\n/)
          .map((para) => el("p", {}, para.trim())),
      );
    case "number":
      return document.createTextNode(typeof value === "number" ? value.toLocaleString(drawing.locale) : String(value));
    case "date": {
      const date = value instanceof Date ? value : new Date(String(value));
      if (Number.isNaN(date.getTime())) return document.createTextNode(String(value));
      const time = el("time", { dateTime: date.toISOString().slice(0, 10) });
      time.textContent = formatDate(date)!;
      return time;
    }
    case "url":
      return el("a", { href: String(value) }, String(value).replace(/^https?:\/\//, ""));
    case "image":
      return el("img", { src: String(value), alt: title, loading: "lazy" });
    case "tags":
      return el(
        "ul",
        { className: "trope-value__tags" },
        ...(Array.isArray(value) ? value : [value]).map((tag) => el("li", {}, optionLabel(field.options, tag))),
      );
    case "boolean":
      return document.createTextNode(value ? "Yes" : "No");
    default:
      return document.createTextNode(String(value));
  }
}
