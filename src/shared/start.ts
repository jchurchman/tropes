import type { CollectionConfig } from "./collection";

interface ItemsController {
  setQuery(query: any): void;
  setError(message: string | undefined): void;
  setItems(items: readonly any[] | undefined): void;
  load(): Promise<void>;
}

/** What the app has set on an element that shows items. */
export interface ItemsProps {
  items?: readonly any[];
  query?: object;
  error?: string;
}

/** Give a new controller what the app has set so far, so that the first drawing already shows it. */
export function startItems(controller: ItemsController, config: CollectionConfig<any, string>, { items, query, error }: ItemsProps): void {
  controller.setQuery(query);
  if (error !== undefined) controller.setError(error);
  const fixed = Array.isArray(config.items) && config.filtering !== "source" ? config.items : undefined;
  if (items ?? fixed) controller.setItems(items ?? fixed);
  else void controller.load();
}
