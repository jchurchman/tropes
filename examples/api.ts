/** A pretend server for the examples: slow, and it never hands out anything it will change later. */
export function pretendApi<T extends { readonly [key: string]: unknown }>(rows: readonly T[], id: keyof T, delay = 600) {
  let stored = rows;
  const wait = () => new Promise((resolve) => setTimeout(resolve, delay));
  return {
    async list(): Promise<readonly T[]> {
      await wait();
      return stored;
    },
    async get(key: unknown): Promise<T | null> {
      await wait();
      return stored.find((row) => row[id] === key) ?? null;
    },
    /** Replace the whole list, as a server that saves an order would. */
    async replace(next: readonly T[]): Promise<void> {
      await wait();
      stored = next;
    },
    async save(changed: T): Promise<T> {
      await wait();
      stored = stored.map((row) => (row[id] === changed[id] ? changed : row));
      return changed;
    },
  };
}
