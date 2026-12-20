import type { ListDetailConfig } from "./config";
import type { Navigation } from "./renderer";

export interface Router extends Navigation {
  /** The id in the current URL, or null. */
  read(): string | null;
  /** Put an id in the URL, adding a history entry. */
  write(id: string | null): void;
  /** Call back when the user goes back/forward. Returns a function that stops listening. */
  listen(onChange: (id: string | null) => void): () => void;
}

export function createRouter(config: ListDetailConfig<unknown>): Router {
  const mode = config.routing ?? "query";
  const param = config.param ?? config.name.singular;

  if (mode === "none") {
    return { hrefFor: () => "#", read: () => null, write: () => {}, listen: () => () => {} };
  }

  const paramsOf = (url: URL) =>
    mode === "query" ? url.searchParams : new URLSearchParams(url.hash.slice(1));

  function hrefFor(id: string | null): string {
    const url = new URL(location.href);
    const params = paramsOf(url);
    if (id === null) params.delete(param);
    else params.set(param, id);
    if (mode === "hash") {
      const hash = params.toString();
      url.hash = hash ? `#${hash}` : "";
    } else {
      url.hash = ""; // an anchor in one item's page means nothing in another's
    }
    return url.pathname + url.search + url.hash;
  }

  return {
    hrefFor,
    read: () => paramsOf(new URL(location.href)).get(param),
    write(id) {
      const href = hrefFor(id);
      if (href !== location.pathname + location.search + location.hash) {
        history.pushState(history.state, "", href);
      }
    },
    listen(onChange) {
      const handler = () => onChange(paramsOf(new URL(location.href)).get(param));
      const events = mode === "hash" ? ["popstate", "hashchange"] : ["popstate"];
      for (const e of events) addEventListener(e, handler);
      return () => {
        for (const e of events) removeEventListener(e, handler);
      };
    },
  };
}
