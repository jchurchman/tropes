import { drawing } from "./drawing";

/** A date (or ISO date text) in the reader's own format, or undefined if it isn't a date. */
export function formatDate(value: unknown): string | undefined {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString(drawing.locale, { dateStyle: "medium", timeZone: "UTC" });
}

/** A time ("09:30") or date and time ("2026-12-31T09:30") in the reader's own format, or undefined if it isn't one. */
export function formatTime(value: string): string | undefined {
  const dated = value.includes("T");
  const date = new Date(`${dated ? value : `1970-01-01T${value}`}Z`);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleString(drawing.locale, { dateStyle: dated ? "medium" : undefined, timeStyle: "short", timeZone: "UTC" });
}

function decimals(n: number): number {
  const [digits = "", exponent = "0"] = String(n).split("e");
  return Math.min(Math.max((digits.split(".")[1]?.length ?? 0) - Number(exponent), 0), 20);
}

/** A number in the reader's own format, unrounded, with at least as many decimals as `step`. */
export function formatNumber(value: number, step = 1): string {
  const minimumFractionDigits = decimals(step);
  return value.toLocaleString(drawing.locale, { minimumFractionDigits, maximumFractionDigits: Math.max(minimumFractionDigits, decimals(value)) });
}
