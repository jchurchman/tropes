import { type AnyComputed, type FieldKey, resolveCollection, type CollectionConfig, type ResolvedCollection } from "../shared/collection";
import { createHeldQuery, readQuery, type FullQuery } from "../shared/held-query";
import { createItemSource, distinctValues, queryItems, type Query } from "../shared/query";

export interface BoardColumn {
  id: string;
  label: string;
  /** A work-in-progress limit, shown on the column ("3 of 5"). Moves past it still work. */
  limit?: number;
}

export interface MoveTarget {
  column: string;
  /** Position in the column after the move, from 0. */
  index: number;
  /** Ids of the cards now around it, for saving an order (e.g. a fractional rank between them). */
  before?: string;
  after?: string;
}

export interface BoardLabels {
  move: string;
  moveTo: (column: string) => string;
  moveUp: string;
  moveDown: string;
  moveTop: string;
  moveBottom: string;
  moved: (title: string, column: string, position: number, total: number) => string;
  moveFailed: (title: string) => string;
  count: (n: number, limit?: number) => string;
  /** A column's count while a search or filter hides some of its cards. */
  countShown: (shown: number, total: number, limit?: number) => string;
  search: string;
  allOption: string;
  /** How many cards on the whole board match the search and filters. */
  results: (n: number) => string;
  /** In a column whose cards are all hidden by the search or filters. */
  noMatches: string;
  empty: string;
  loading: string;
  loadFailed: string;
}

export interface BoardConfig<Item = Record<string, unknown>, Computed extends string = AnyComputed<Item>> extends CollectionConfig<Item, Computed> {
  /** Names the board, e.g. "Project board". */
  title: string;
  /** The columns, in order. Default: one for each of the column field's `options`. */
  columns?: BoardColumn[];
  board: {
    /** Field holding the id of the column each card is in. */
    column: NoInfer<FieldKey<Item, Computed>>;
    /** Field shown as each card's title. */
    title: NoInfer<FieldKey<Item, Computed>>;
    /** Small extra fields on each card. */
    meta?: NoInfer<FieldKey<Item, Computed>>[];
  };
  /** Makes each card's title a link, e.g. to its list-detail page. */
  cardHref?: (id: string, item: Item) => string;
  /**
   * Called with the href when someone clicks a card's link; pass it to your router. Without it the
   * browser follows the link. New-tab clicks are always the browser's.
   */
  onNavigate?: (href: string) => void;
  /**
   * Save a move: tropes doesn't. The card moves on screen at once; return `{ error }` (or throw) to
   * put it back and announce the problem.
   */
  onMove: (item: Item, to: MoveTarget) => void | { error?: string } | Promise<void | { error?: string }>;
  /**
   * Hands the search and filters to your app. Called with the whole query when someone changes part of it;
   * nothing changes on screen until you set the element's `query`. Without it, the board keeps them itself,
   * and forgets them when it leaves the page.
   */
  onQuery?: (query: FullQuery) => void;
  labels?: Partial<BoardLabels>;
}

export function defineBoard<Item, Computed extends string = AnyComputed<Item>>(config: BoardConfig<Item, Computed>): BoardConfig<Item, Computed> {
  return config;
}

export interface ResolvedBoard<Item> extends ResolvedCollection<Item> {
  config: BoardConfig<Item, string>;
  columns: BoardColumn[];
  labels: BoardLabels;
}

export function resolveBoard<Item>(config: BoardConfig<Item, string>): ResolvedBoard<Item> {
  const { board } = config;
  const collection = resolveCollection(config, "board", [board.column, board.title, ...(board.meta ?? [])]);
  const columns = config.columns ?? collection.field(board.column).options?.map(({ value, label }) => ({ id: value, label }));
  if (!columns) throw new Error(`tropes/board: needs \`columns\`, or \`options\` on the "${board.column}" field`);
  if (!columns.length) throw new Error("tropes/board: needs at least one column");
  return {
    ...collection,
    config,
    columns,
    labels: {
      move: "Move",
      moveTo: (column) => `Move to ${column}`,
      moveUp: "Move up",
      moveDown: "Move down",
      moveTop: "Move to top",
      moveBottom: "Move to bottom",
      moved: (title, column, position, total) => `Moved “${title}” to ${column}, ${position} of ${total}.`,
      moveFailed: (title) => `Couldn't move “${title}”. It's back where it was.`,
      count: (n, limit) => (limit ? `${n} of ${limit}` : String(n)),
      countShown: (shown, total, limit) => `${shown} shown, ${limit ? `${total} of ${limit}` : `${total} in all`}`,
      search: `Search ${collection.plural}`,
      allOption: "All",
      results: (n) => (n ? `${n} ${n === 1 ? `${collection.singular} matches` : `${collection.plural} match`}.` : `No ${collection.plural} match.`),
      noMatches: `No matching ${collection.plural}`,
      empty: `No ${collection.plural}`,
      loading: `Loading ${collection.plural}…`,
      loadFailed: `Couldn't load ${collection.plural}.`,
      ...config.labels,
    },
  };
}

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface BoardState {
  status: LoadStatus;
  /** A message from the app about loading, shown along with whatever cards there are. */
  error?: string;
  /** Card ids per column id, in order: every card, including any the search or filters hide. */
  columns: Record<string, string[]>;
  text: string;
  filters: Record<string, string>;
  /** The last thing to announce, with a counter so repeats are announced again. */
  announcement?: { text: string; n: number };
  /** The card that just moved, so a renderer can put focus back on it. */
  moved?: string;
}

export interface BoardController<Item> {
  readonly resolved: ResolvedBoard<Item>;
  getState(): BoardState;
  item(id: string): Item | undefined;
  titleOf(id: string): string;
  columnOf(id: string): string | undefined;
  /** Whether a search or filter is in force. */
  filtering(): boolean;
  /** The ids of a column's cards that match the search and filters, in order. */
  visible(column: string): string[];
  /** The values to offer for a filter. */
  options(key: string): string[];
  /** The app says what to show: see `onQuery`. Undefined is every card. */
  setQuery(query: Query | undefined): void;
  /** The newest search and filters asked for, for the controls to show. The app may not have answered `onQuery` yet. */
  asked(): FullQuery;
  setText(text: string): void;
  setFilter(key: string, value: string): void;
  /** Ask the config's `items`. The element does this when the app hasn't set its `items` property. */
  load(): Promise<void>;
  /**
   * Show the app's items. Undefined means loading. A card whose move is still being saved stays
   * where it was put; everything else follows the items.
   */
  setItems(items: readonly Item[] | undefined): void;
  setError(message: string | undefined): void;
  /**
   * Move a card to a position in the whole column, hidden cards included. Shown at once; undone if
   * onMove fails. Resolves true if it stuck.
   */
  move(id: string, column: string, index: number): Promise<boolean>;
  subscribe(listener: (state: BoardState) => void): () => void;
}

/** Card ids grouped by column, keeping the items' order. Cards in unknown columns go to the first. */
export function groupCards<Item>(resolved: ResolvedBoard<Item>, items: readonly Item[]): Record<string, string[]> {
  const { config } = resolved;
  const idField = resolved.field(config.id);
  const columnField = resolved.field(config.board.column);
  const columns: Record<string, string[]> = Object.fromEntries(resolved.columns.map((c) => [c.id, []]));
  for (const item of items) {
    const column = String(columnField.read(item));
    (columns[column] ?? columns[resolved.columns[0]!.id]!).push(String(idField.read(item)));
  }
  return columns;
}

/** Where a card was: its column, and the order of that column with the card still in it. */
interface Place {
  column: string;
  order: string[];
}

/**
 * Put a card back where it was in a column that may have changed since: after the nearest card that
 * used to be above it, else before the nearest one that used to be below.
 */
function putBack(ids: string[], id: string, order: string[]): string[] {
  const was = order.indexOf(id);
  const above = order.slice(0, was).reverse().find((x) => ids.includes(x));
  const below = order.slice(was + 1).find((x) => ids.includes(x));
  let at = ids.length;
  if (was === 0) at = 0;
  else if (above !== undefined) at = ids.indexOf(above) + 1;
  else if (below !== undefined) at = ids.indexOf(below);
  return [...ids.slice(0, at), id, ...ids.slice(at)];
}

export function createBoardController<Item>(config: BoardConfig<Item, string>): BoardController<Item> {
  const resolved = resolveBoard(config);
  if (config.filtering === "source" && (config.search?.length || config.filters?.length)) {
    throw new Error('tropes/board: can\'t search or filter with filtering: "source". The board needs every card, to know its real neighbours and counts.');
  }
  const idField = resolved.field(config.id);
  const titleField = resolved.field(config.board.title);
  const listeners = new Set<(state: BoardState) => void>();
  const source = createItemSource(config, resolved);
  const noCards = () => groupCards(resolved, []);
  let byId = new Map<string, Item>();
  let state: BoardState = { status: "idle", columns: noCards(), text: "", filters: {} };
  let announced = 0;
  // Each card's moves that aren't settled yet, oldest first, with where the card was before each. A
  // failed save only undoes its own move, so moves of other cards (and later ones of this card) stand.
  const unsaved = new Map<string, { from: Place }[]>();

  let matching: Set<string> | undefined;

  function update(patch: Partial<BoardState>) {
    state = { ...state, ...patch };
    for (const listener of listeners) listener(state);
  }
  const held = createHeldQuery<FullQuery>({
    start: { text: "", filters: {} },
    read: (query) => {
      const { text, filters } = readQuery(query, resolved, config.filters);
      return { text, filters };
    },
    onQuery: config.onQuery,
    apply(query) {
      matching = undefined;
      update(query);
    },
  });
  const announce = (text: string) => ({ text, n: ++announced });
  const columnOf = (id: string) => Object.keys(state.columns).find((c) => state.columns[c]!.includes(id));
  const filtering = () => state.text.trim() !== "" || Object.values(state.filters).some(Boolean);
  const matches = () =>
    (matching ??= new Set(queryItems(config, resolved, [...byId.values()], state).map((item) => String(idField.read(item)))));
  const titleOf = (id: string) => {
    const item = byId.get(id);
    return item === undefined ? id : String(titleField.read(item) ?? id);
  };

  function show(items: readonly Item[]) {
    byId = new Map(items.map((item) => [String(idField.read(item)), item]));
    matching = undefined;
    const columns = groupCards(resolved, items);
    const saving = [...unsaved].filter(([, moves]) => moves.length);
    // If a save fails, its card goes where the newest items have it.
    for (const [id, moves] of saving) {
      const home = Object.keys(columns).find((c) => columns[c]!.includes(id));
      if (home) moves[0]!.from = { column: home, order: columns[home]! };
    }
    for (const [id] of saving) {
      const at = columnOf(id);
      if (!byId.has(id) || !at) continue;
      for (const c of Object.keys(columns)) columns[c] = columns[c]!.filter((x) => x !== id);
      columns[at] = putBack(columns[at]!, id, state.columns[at]!);
    }
    update({ status: "ready", columns });
  }

  async function load() {
    update({ status: "loading" });
    if (config.items === undefined) return; // the app will set them
    try {
      const items = await source.fetch({});
      if (items) show(items);
    } catch {
      update({ status: "error" });
    }
  }

  return {
    resolved,
    getState: () => state,
    item: (id) => byId.get(id),
    titleOf,
    columnOf,

    filtering,
    visible(column) {
      const ids = state.columns[column] ?? [];
      return filtering() ? ids.filter((id) => matches().has(id)) : [...ids];
    },
    options: (key) => distinctValues(resolved.field(key), [...byId.values()]),
    setQuery: held.set,
    asked: held.asked,
    setText: (text) => held.change({ text }),
    setFilter(key, value) {
      resolved.field(key);
      held.change({ filters: { ...held.asked().filters, [key]: value } });
    },

    load,

    setItems(items) {
      source.cancel();
      if (items) show(items);
      else if (config.items !== undefined) void load();
      else {
        byId = new Map();
        matching = undefined;
        update({ status: "loading", columns: noCards() });
      }
    },
    setError: (error) => update({ error }),

    async move(id, column, index) {
      const from = columnOf(id);
      const item = byId.get(id);
      if (!from || !item || !state.columns[column]) return false;
      const before = state.columns;
      const columns = Object.fromEntries(Object.entries(before).map(([k, ids]) => [k, ids.filter((x) => x !== id)]));
      const target = columns[column]!;
      const at = Math.max(0, Math.min(index, target.length));
      if (from === column && before[column]!.indexOf(id) === at) return true; // nowhere to go
      target.splice(at, 0, id);
      const thisMove = { from: { column: from, order: before[from]! } };
      unsaved.set(id, [...(unsaved.get(id) ?? []), thisMove]);
      const title = titleOf(id);
      const label = resolved.columns.find((c) => c.id === column)!.label;
      update({ columns, moved: id, announcement: announce(resolved.labels.moved(title, label, at + 1, target.length)) });

      let error: string | undefined;
      try {
        const result = await config.onMove(item, { column, index: at, before: target[at - 1], after: target[at + 1] });
        if (result && result.error) error = result.error;
      } catch {
        error = resolved.labels.moveFailed(title);
      }

      const moves = unsaved.get(id) ?? [];
      const i = moves.indexOf(thisMove);
      if (!error) {
        // Saved here, so earlier moves no longer matter, however they turn out.
        if (i >= 0) unsaved.set(id, moves.slice(i + 1));
        return true;
      }
      if (i < 0) return false; // a later move of this card has already been saved
      unsaved.set(id, moves.filter((m) => m !== thisMove));
      const next = moves[i + 1];
      if (next) {
        // The card has moved on since. Leave it, but if that move fails too, go back past this one.
        next.from = thisMove.from;
        return false;
      }
      if (!byId.has(id)) return false; // no longer in the items, so there's nothing to put back
      const { column: home, order } = thisMove.from;
      const without = Object.fromEntries(Object.entries(state.columns).map(([k, ids]) => [k, ids.filter((x) => x !== id)]));
      update({ columns: { ...without, [home]: putBack(without[home]!, id, order) }, moved: id, announcement: announce(error) });
      return false;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
