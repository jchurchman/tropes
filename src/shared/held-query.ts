import type { Query, Sort } from "./query";
import type { ResolvedCollection } from "./collection";

/** What a table shows: the search, filters, sort and page. */
export interface TableQuery extends Query {
  /** 1-based. */
  page?: number;
}

/** A query with every part filled in, as `onQuery` gets it. Filters that aren't in use are left out. */
export type FullQuery = Required<Pick<Query, "text" | "filters">>;
export type FullTableQuery = FullQuery & { sort?: Sort; page: number };

export interface HeldQuery<Q extends FullQuery> {
  /** The newest query anyone asked for. While the app hasn't answered `onQuery` yet, that's ahead of what's shown. */
  asked(): Q;
  /** Someone changed part of it. Goes to the app if it has an `onQuery`, else takes effect at once. */
  change(patch: Partial<Q>): void;
  /** The app says what to show. The same query as last time does nothing. */
  set(query: TableQuery | undefined): void;
}

const inUse = (filters: Record<string, string>) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value));

export function sameQuery(a: FullQuery & { sort?: Sort; page?: number }, b: FullQuery & { sort?: Sort; page?: number }): boolean {
  const flat = ({ text, filters, sort, page }: typeof a) =>
    JSON.stringify([text.trim(), Object.entries(inUse(filters)).sort(([x], [y]) => (x < y ? -1 : 1)), sort && [sort.key, sort.direction ?? "asc"], page]);
  return flat(a) === flat(b);
}

/**
 * Who holds a trope's query. With `onQuery` it's the app: a change is only reported, and shows once the
 * app sets it, so the URL (or wherever the app keeps it) and the screen can't disagree. Without it, the
 * element looks after itself, as an <input> does.
 *
 * The app may answer late, while someone is still typing. An answer to an earlier report is shown, but
 * isn't taken as a new wish, so it never overwrites the newer text in the search box.
 */
export function createHeldQuery<Q extends FullQuery>(options: {
  /** What an absent query means. */
  start: Q;
  /** The app's query with defaults filled in, and anything the config doesn't know left out. */
  read(query: TableQuery): Q;
  onQuery?: (query: Q) => void;
  /** Show it. */
  apply(query: Q): void;
}): HeldQuery<Q> {
  const { start, read, onQuery, apply } = options;
  let asked = start;
  let set = start;
  let unanswered: Q[] = [];
  return {
    asked: () => asked,
    change(patch) {
      asked = { ...asked, ...patch };
      if (!onQuery) return apply(asked);
      asked = { ...asked, filters: inUse(asked.filters) };
      unanswered.push(asked);
      onQuery(asked);
    },
    set(query) {
      const next = read(query ?? {});
      const answered = unanswered.map((reported) => sameQuery(reported, next)).lastIndexOf(true);
      if (sameQuery(next, set)) {
        // Usually only a redraw, unless someone has changed it and changed it back.
        if (answered >= 0) unanswered = unanswered.slice(answered + 1);
        return;
      }
      set = next;
      unanswered = answered < 0 ? [] : unanswered.slice(answered + 1);
      if (!unanswered.length && !sameQuery(asked, next)) asked = next;
      apply(next);
    },
  };
}

/** Reads an app's query for a collection. It often comes from a URL, which anyone can edit, so unknown keys are dropped. */
export function readQuery<Item>(query: Query, resolved: ResolvedCollection<Item>, filterable: readonly string[] = []): FullQuery & { sort?: Sort } {
  const { text, filters, sort } = query;
  return {
    text: String(text ?? ""),
    filters: Object.fromEntries(Object.entries(inUse(filters ?? {})).filter(([key]) => filterable.includes(key))),
    ...(sort && resolved.fields.has(sort.key) ? { sort: { key: sort.key, direction: sort.direction === "desc" ? "desc" : "asc" } } : {}),
  };
}
