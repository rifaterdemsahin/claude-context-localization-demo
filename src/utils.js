/**
 * utils.js — Pure helpers shared across the simulation.
 *
 * Pricing & latency constants are *simulated* but realistic order-of-magnitude
 * figures used to make the token-cost story concrete and comparable.
 */

// Simulated per-token cost model (Claude-class input pricing ≈ $3.00 / 1M tokens).
export const USD_PER_MILLION_INPUT_TOKENS = 3.0;

// Simulated time-to-first-token scaling: more context ⇒ proportionally more latency.
export const MS_PER_TOKEN = 0.45;

// Simulated I/O cost to "materialize" a single rule/exemplar file into context.
export const IO_LATENCY_PER_FILE_MS = 18;

/** Promise-based sleep. */
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Simulated wall-clock latency attributable to a context payload size. */
export const msForTokens = (tokens) => Math.round(tokens * MS_PER_TOKEN);

/** Simulated dollar cost of consuming `tokens` input tokens. */
export const costForTokens = (tokens) => (tokens / 1_000_000) * USD_PER_MILLION_INPUT_TOKENS;

/** Percentage with a single-decimal precision; safe against zero denominator. */
export const pct = (num, den) => (den === 0 ? 0 : (num / den) * 100);

/** Integer thousands-formatter, e.g. 4460 -> "4,460". */
export const fmt = (n) => Math.round(n).toLocaleString('en-US');

/** Dollar formatter with adaptive precision, e.g. 0.01338 -> "$0.0134". */
export const usd = (n) => '$' + Number(n).toFixed(4);

/** Clamp a number into [lo, hi]. */
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/** Sum a numeric field across an array of objects. */
export const sumBy = (arr, fn) => arr.reduce((acc, x) => acc + fn(x), 0);

/**
 * Render a simple ASCII table from a list of row objects.
 * @param {string[]} headers
 * @param {Array<Record<string,*>>} rows  keys must align with headers
 * @param {Record<string,(v:*)=>string>} fmts optional per-column formatters
 */
export function asciiTable(headers, rows, fmts = {}) {
  const cols = headers.map((h) => String(h));
  const data = rows.map((r) => headers.map((h) => {
    const raw = r[h];
    const f = fmts[h];
    return f ? f(raw) : String(raw ?? '');
  }));
  const widths = headers.map((h, i) =>
    Math.max(String(h).length, ...data.map((row) => String(row[i]).length))
  );
  const sep = (l, r, m) => l + widths.map((w) => '─'.repeat(w + 2)).join(m) + r;
  const render = (cells) => '│ ' + cells.map((c, i) => String(c).padEnd(widths[i])).join(' │ ') + ' │';
  const lines = [sep('┌', '┐', '┬'), render(cols), sep('├', '┤', '┼'), ...data.map(render), sep('└', '┘', '┴')];
  return lines.join('\n');
}
