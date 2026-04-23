/**
 * Minimal phpMyAdmin SQL dump parser — reads `INSERT INTO \`table\` (cols...) VALUES (...)...`
 * statements from the legacy geos_db.sql file and yields rows as typed
 * objects. We only need to handle what mysqldump's default output emits:
 *
 *   - Single- and multi-row INSERT statements (up to ~1MB per statement).
 *   - String literals single-quoted, with escape sequences:
 *       \\  \'  \"  \n  \r  \t  \0  \Z  \b
 *   - NULL literal (unquoted).
 *   - Integers (decimal) and floats.
 *   - Hex bytes (not used by this dump).
 *
 * We don't need to handle multi-statement files with semicolons inside
 * string literals (phpMyAdmin always escapes those) or DDL — we match only
 * INSERT statements.
 */
import { createReadStream } from "node:fs";
import readline from "node:readline";

export type Row = Record<string, string | number | null>;

/**
 * Read a phpMyAdmin dump and yield one Row per INSERT row for the given
 * tables. Columns are captured from the `INSERT INTO ... (col1, col2, ...) VALUES`
 * prefix. Statement terminator is `;` at end of line.
 */
export async function* streamDumpRows(
  filePath: string,
  tables: readonly string[],
): AsyncGenerator<{ table: string; row: Row }> {
  const want = new Set(tables);
  const stream = createReadStream(filePath, { encoding: "utf-8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let buf = "";
  let inStmt = false;
  let curTable: string | null = null;
  let curColumns: string[] = [];

  for await (const line of rl) {
    // Detect start of INSERT
    if (!inStmt) {
      const m = line.match(/^INSERT INTO `([^`]+)` \(([^)]+)\) VALUES\s*(.*)$/);
      if (!m) continue;
      const table = m[1]!;
      if (!want.has(table)) continue;
      curTable = table;
      curColumns = m[2]!
        .split(",")
        .map((c) => c.trim().replace(/^`|`$/g, ""));
      buf = m[3] ?? "";
      inStmt = true;
    } else {
      buf += "\n" + line;
    }

    // Statement ends with a semicolon on a line by itself (after the last
    // row tuple). We look for `;` at end-of-buffer as a cheap detector.
    if (buf.trimEnd().endsWith(";")) {
      const body = buf.trimEnd().slice(0, -1);
      for (const tuple of splitTuples(body)) {
        const values = parseValueList(tuple);
        if (values.length !== curColumns.length) {
          throw new Error(
            `Column count mismatch in table ${curTable}: expected ${curColumns.length}, got ${values.length}. Tuple: ${tuple.slice(0, 120)}...`,
          );
        }
        const row: Row = {};
        for (let i = 0; i < curColumns.length; i++) {
          row[curColumns[i]!] = values[i]!;
        }
        yield { table: curTable!, row };
      }
      inStmt = false;
      buf = "";
      curTable = null;
    }
  }
}

/**
 * Split "(a, b, c), (d, e, f), (g, h, i)" into ["a, b, c", "d, e, f", "g, h, i"].
 * Respects quoting — paren counting only happens outside of string literals.
 */
export function splitTuples(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let start = -1;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (c === "\\") {
        escaped = true;
      } else if (c === "'") {
        inString = false;
      }
      continue;
    }
    if (c === "'") {
      inString = true;
      continue;
    }
    if (c === "(") {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (c === ")") {
      depth--;
      if (depth === 0 && start !== -1) {
        out.push(body.slice(start, i));
        start = -1;
      }
    }
  }
  return out;
}

/**
 * Parse one value list — "1, 'hello\\nworld', NULL, 42" → [1, "hello\nworld", null, 42].
 */
export function parseValueList(src: string): Array<string | number | null> {
  const out: Array<string | number | null> = [];
  let i = 0;
  const N = src.length;
  while (i < N) {
    // Skip whitespace and leading comma
    while (i < N && /[\s,]/.test(src[i]!)) i++;
    if (i >= N) break;
    const c = src[i]!;
    if (c === "'") {
      // String literal
      i++;
      let s = "";
      while (i < N) {
        const ch = src[i]!;
        if (ch === "\\") {
          const next = src[i + 1];
          switch (next) {
            case "n":
              s += "\n";
              break;
            case "r":
              s += "\r";
              break;
            case "t":
              s += "\t";
              break;
            case "0":
              s += "\0";
              break;
            case "b":
              s += "\b";
              break;
            case "Z":
              s += "\x1a";
              break;
            case "\\":
              s += "\\";
              break;
            case "'":
              s += "'";
              break;
            case '"':
              s += '"';
              break;
            default:
              s += next ?? "";
              break;
          }
          i += 2;
        } else if (ch === "'") {
          // Doubled '' means a literal single quote (MySQL also accepts this)
          if (src[i + 1] === "'") {
            s += "'";
            i += 2;
          } else {
            i++;
            break;
          }
        } else {
          s += ch;
          i++;
        }
      }
      out.push(s);
    } else if (/^NULL\b/i.test(src.slice(i))) {
      out.push(null);
      i += 4;
    } else {
      // Numeric literal (int or float, possibly negative)
      let j = i;
      if (src[j] === "-" || src[j] === "+") j++;
      while (j < N && /[0-9.eE+\-]/.test(src[j]!)) j++;
      const token = src.slice(i, j);
      const n = Number(token);
      out.push(Number.isFinite(n) ? n : token);
      i = j;
    }
  }
  return out;
}

/**
 * Load all rows for a single table into memory. Good for small reference
 * tables (categories, sections). Use streamDumpRows() for large tables.
 */
export async function loadTable(
  filePath: string,
  table: string,
): Promise<Row[]> {
  const rows: Row[] = [];
  for await (const rec of streamDumpRows(filePath, [table])) {
    rows.push(rec.row);
  }
  return rows;
}
