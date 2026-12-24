import { el, errorLine, setMessage } from "../shared/dom";
import { keepFocus } from "../shared/keep-focus";
import { routedLink } from "../shared/link";
import type { DetailController } from "./core";
import type { DetailRenderer } from "./renderer";
import { detailView } from "./view";

/**
 * Plain semantic HTML: an <article> with an optional back link, the app's error, a status line for
 * "Saved.", then the item (see detailView). Drawing never moves focus; focus() does, and editing
 * moves it into the form and back to the Edit button. Unstyled except trope-detail* class names.
 */
export const htmlRenderer: DetailRenderer = {
  mount<Item>(host: HTMLElement, controller: DetailController<Item>) {
    const { resolved, config } = controller;
    const root = el("article", { className: "trope-detail" });
    root.dataset.collection = resolved.plural;
    if (config.back) {
      root.append(el("p", {}, routedLink({ className: "trope-detail__back", href: config.back.href }, config.onNavigate, config.back.label)));
    }
    const error = errorLine("trope-detail__error");
    const notice = el("p", { className: "trope-detail__notice" });
    notice.setAttribute("role", "status");
    const view = detailView(resolved, "trope-detail", controller);
    root.append(error, notice, view.element);

    let first = true;
    let last = controller.getState();
    let lastMessage = "";
    let lastId: string | undefined;
    let focusWanted = false;

    function sync() {
      const state = controller.getState();
      setMessage(error, state.error);
      const loading = state.status === "loading";
      root.setAttribute("aria-busy", String(loading && !state.error));
      const message = loading && !state.error ? resolved.labels.loading : "";

      // An open edit form is never redrawn, whatever the app sets meanwhile, so nothing typed is lost.
      const same =
        !first &&
        state.editing === last.editing &&
        (state.editing || (state.item === last.item && state.status === last.status && message === lastMessage));
      if (!same) {
        keepFocus(
          view.element,
          () =>
            view.show(
              state.item !== undefined ? { item: state.item, editing: state.editing } : state.status === "missing" ? { missing: true } : { message },
            ),
          root,
        );
      }
      if (notice.textContent !== (state.notice ?? "")) notice.textContent = state.notice ?? "";

      // Into the edit form's first field; back to the Edit button when editing ends, but not when it
      // ended because the app moved to another item: focus() is for the app to ask.
      const id = state.item === undefined ? lastId : String(resolved.fields.get(resolved.id)!.read(state.item));
      if (!first && state.editing !== last.editing) {
        if (state.editing) view.focusFirstField();
        else if (id === lastId) view.focusEditButton();
      }
      lastId = id;
      if (focusWanted && !loading && root.isConnected) focusWanted = !view.focusHeading();
      first = false;
      last = state;
      lastMessage = message;
    }

    const unsubscribe = controller.subscribe(sync);
    sync();
    host.append(root);

    return {
      focus() {
        focusWanted = true;
        sync();
      },
      unmount() {
        view.unmount();
        unsubscribe();
        root.remove();
      },
    };
  },
};
