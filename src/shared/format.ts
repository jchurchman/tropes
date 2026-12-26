/** A date (or ISO date text) in the reader's own format, or undefined if it isn't a date. */
export function formatDate(value: unknown): string | undefined {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString(undefined, { dateStyle: "medium", timeZone: "UTC" });
}

function decimals(n: number): number {
  const [digits = "", exponent = "0"] = String(n).split("e");
  return Math.min(Math.max((digits.split(".")[1]?.length ?? 0) - Number(exponent), 0), 20);
}

/** A number in the reader's own format, unrounded, with at least as many decimals as `step`. */
export function formatNumber(value: number, step = 1): string {
  const minimumFractionDigits = decimals(step);
  return value.toLocaleString(undefined, { minimumFractionDigits, maximumFractionDigits: Math.max(minimumFractionDigits, decimals(value)) });
}
