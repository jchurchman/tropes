import type { SubmitResult, Values } from "../form/config";
import { createFormController } from "../form/core";
import { htmlRenderer as formRenderer } from "../form/html-renderer";
import { el } from "../shared/dom";
import { renderValue } from "../shared/render-value";
import type { ResolvedDetail } from "./config";
import { editForm } from "./edit";

/** What the view shows: an item (read or being edited), that there's no such item, or a message. */
export type DetailShown<Item> =
  | { item: Item; editing: boolean }
  | { missing: true }
  | { message: string };

export interface DetailActions {
  edit(): void;
  save(values: Values): Promise<SubmitResult | void>;
  cancelEditing(): Promise<void>;
  setUnsaved(unsaved: boolean): void;
}

export interface DetailView<Item> {
  /** Holds the heading and everything under it. */
  readonly element: HTMLElement;
  show(shown: DetailShown<Item>): void;
  /** Focus the heading, if there is one. Returns whether there was. */
  focusHeading(): boolean;
  focusEditButton(): void;
  focusFirstField(): void;
  unmount(): void;
}

/**
 * The semantic HTML for one item, shared by `<trope-detail>` and list-detail: a heading at the
 * configured level (drawn by the title field's `render`, if any), an Edit button, the body, and a
 * <dl> of fields; or the edit form in their place. Class names start with `block`.
 */
export function detailView<Item>(detail: ResolvedDetail<Item>, block: string, actions: DetailActions): DetailView<Item> {
  const { labels } = detail;
  const element = el("div", { className: `${block}__detail-body` });
  let unmountForm: (() => void) | undefined;

  function heading(...content: (Node | string)[]): HTMLElement {
    const h = document.createElement(`h${detail.heading}`);
    h.className = `${block}__heading`;
    h.tabIndex = -1;
    h.append(...content);
    return h;
  }

  function itemHeading(item: Item): { node: HTMLElement; text: string } {
    const text = String(detail.title.read(item) ?? detail.fields.get(detail.id)!.read(item));
    return { node: heading(renderValue(detail.title, item, text) ?? text), text };
  }

  function show(shown: DetailShown<Item>) {
    unmountForm?.();
    unmountForm = undefined;
    if ("message" in shown) {
      element.replaceChildren(...(shown.message ? [el("p", { className: `${block}__status` }, shown.message)] : []));
      return;
    }
    if ("missing" in shown) {
      element.replaceChildren(heading(labels.notFound));
      return;
    }
    const { item, editing } = shown;
    const { node, text: title } = itemHeading(item);

    if (editing) {
      const formHost = el("div", { className: `${block}__edit-form` });
      const form = createFormController(editForm(detail, item, actions.save, () => void actions.cancelEditing()));
      const unmount = formRenderer.mount(formHost, form);
      const unsubscribe = form.subscribe(({ unsaved }) => actions.setUnsaved(unsaved));
      unmountForm = () => {
        unsubscribe();
        unmount();
      };
      element.replaceChildren(node, formHost);
      return;
    }

    const parts: Node[] = [node];
    if (detail.edit) {
      const edit = el("button", { type: "button", className: `${block}__edit` }, labels.edit);
      edit.addEventListener("click", actions.edit);
      parts.push(el("p", {}, edit));
    }
    if (detail.body) {
      const body = renderValue(detail.body, item, title);
      if (body) parts.push(el("div", { className: `${block}__body` }, body));
    }
    const dl = el("dl", { className: `${block}__fields` });
    for (const field of detail.detailFields) {
      const value = renderValue(field, item, title);
      if (!value) continue;
      const group = el("div", { className: `${block}__field ${block}__field--${field.type}` });
      group.dataset.field = field.key;
      group.append(el("dt", {}, field.label), el("dd", {}, value));
      dl.append(group);
    }
    if (dl.childElementCount) parts.push(dl);
    element.replaceChildren(...parts);
  }

  const find = (selector: string) => element.querySelector<HTMLElement>(selector);
  return {
    element,
    show,
    focusHeading() {
      const h = find(`.${block}__heading`);
      h?.focus();
      return h !== null;
    },
    focusEditButton: () => find(`.${block}__edit`)?.focus(),
    focusFirstField: () => find(".trope-form input, .trope-form textarea, .trope-form select")?.focus(),
    unmount() {
      unmountForm?.();
      unmountForm = undefined;
    },
  };
}
