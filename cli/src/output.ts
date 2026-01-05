// Markdown output helpers for CLI

export function mdHeading(text: string, level: 1 | 2 | 3 = 2): void {
  const prefix = "#".repeat(level);
  console.log(`${prefix} ${text}\n`);
}

export function mdTable(headers: string[], rows: string[][]): void {
  if (rows.length === 0) {
    console.log("(none)\n");
    return;
  }
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`|${headers.map(() => "---").join("|")}|`);
  for (const row of rows) {
    console.log(`| ${row.join(" | ")} |`);
  }
  console.log("");
}

export function mdKeyValue(pairs: [string, string | undefined | null][]): void {
  console.log("| Field | Value |");
  console.log("|-------|-------|");
  for (const [k, v] of pairs) {
    console.log(`| ${k} | ${v ?? "-"} |`);
  }
  console.log("");
}

export function mdCodeBlock(content: string, lang = ""): void {
  console.log(`\`\`\`${lang}`);
  console.log(content);
  console.log("```\n");
}

export function mdList(items: string[]): void {
  if (items.length === 0) {
    console.log("(none)\n");
    return;
  }
  for (const item of items) {
    console.log(`- ${item}`);
  }
  console.log("");
}

// Format a value for display - handles arrays, objects, booleans
export function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "-";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") return value || "-";
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "(none)";
    return value.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join(", ");
  }
  if (typeof value === "object") {
    return JSON.stringify(value);
  }
  return String(value);
}
