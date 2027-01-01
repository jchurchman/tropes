/**
 * What a server sets while it draws (see tropes/server). Empty in a browser, where ids are counted
 * and dates and numbers follow the reader's own language.
 */
export const drawing: { id?: string; locale?: string } = {};

let count = 0;

/** A prefix for the ids inside one drawn trope, different for each on the page. */
export const instanceId = (block: string): string => `${block}-${drawing.id ?? ++count}`;
