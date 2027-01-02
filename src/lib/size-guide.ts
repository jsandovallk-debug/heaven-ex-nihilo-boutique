// The size chart shown on every garment page. Saved inside site_content.productPage and read
// only through parseSizeTable, so a badly saved chart can never break the page.

export interface SizeTable {
  /** Column headings; the first one names the size. */
  columns: string[];
  /** One row per size, each with one cell per column. */
  rows: string[][];
}

export const MIN_SIZE_COLUMNS = 2;
export const MAX_SIZE_COLUMNS = 6;
export const MAX_SIZE_ROWS = 12;
export const MAX_SIZE_HEADING = 30;
export const MAX_SIZE_CELL = 24;

const cell = (value: unknown, max: number) =>
  typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, max) : "";

/** Drops unnamed columns and sizes without a name; an unusable chart falls back whole. */
export function parseSizeTable(raw: unknown, fallback: SizeTable): SizeTable {
  const saved = raw !== null && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const headings = Array.isArray(saved["columns"]) ? (saved["columns"] as unknown[]).map((v) => cell(v, MAX_SIZE_HEADING)) : [];
  const kept = headings.map((heading, index) => ({ heading, index })).filter((c) => c.heading).slice(0, MAX_SIZE_COLUMNS);
  if (kept.length < MIN_SIZE_COLUMNS || !Array.isArray(saved["rows"])) return fallback;
  const rows = (saved["rows"] as unknown[])
    .map((row) => kept.map((c) => cell(Array.isArray(row) ? row[c.index] : undefined, MAX_SIZE_CELL)))
    .filter((row) => row[0])
    .slice(0, MAX_SIZE_ROWS);
  return { columns: kept.map((c) => c.heading), rows };
}
