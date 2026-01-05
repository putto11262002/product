// File input helpers for CLI
import { readFile } from "node:fs/promises";

export async function readJsonFile<T>(path: string): Promise<T> {
  const content = await readFile(path, "utf8");
  return JSON.parse(content) as T;
}

export async function readMarkdownFile(path: string): Promise<string> {
  return await readFile(path, "utf8");
}

// Parse repeatable args - citty may pass as array or single value
export function toArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

// Parse key=value,key2=value2 format for complex repeatable args
export function parseKeyValueArg(arg: string): Record<string, string> {
  const result: Record<string, string> = {};
  const pairs = arg.split(",");
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    const value = pair.slice(eqIndex + 1).trim();
    if (key) result[key] = value;
  }
  return result;
}
