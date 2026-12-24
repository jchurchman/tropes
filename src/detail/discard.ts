/**
 * What Cancel does in edit mode: ends editing, after asking `confirm` when there are changes. It asks
 * once at a time, and an answer that comes after that edit has ended is ignored.
 */
export function createDiscard(controller: { isEditing(): boolean; stop(): void }) {
  // Counts edits, to tell the one that was asked about from a later one.
  let edit = 0;
  let asking: number | undefined;
  return {
    started: () => void edit++,
    async cancel(confirm: (() => boolean | Promise<boolean>) | undefined): Promise<void> {
      if (!confirm) return controller.stop();
      const asked = edit;
      if (asking === asked) return;
      asking = asked;
      try {
        const discard = await confirm();
        if (discard && edit === asked && controller.isEditing()) controller.stop();
      } finally {
        if (asking === asked) asking = undefined;
      }
    },
  };
}
