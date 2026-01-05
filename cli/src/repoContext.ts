import { readFile } from "node:fs/promises";
import * as path from "node:path";

export type RepoProductContext = {
  version: number;
  productId: string;
};

export type LoadedRepoProductContext = {
  repoRoot: string;
  filePath: string;
  context: RepoProductContext;
};

let cached: LoadedRepoProductContext | null = null;

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function asUuid(value: unknown): string | undefined {
  const s = asString(value);
  if (!s) return undefined;
  // Light validation: full validation happens in services.
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
    ? s
    : undefined;
}

function parseRepoProductContext(raw: unknown): RepoProductContext {
  if (!isObject(raw)) throw new Error("Invalid .product.json: expected an object");

  const version = typeof raw.version === "number" && Number.isInteger(raw.version) && raw.version >= 1 ? raw.version : 1;

  const productId = asUuid(raw.productId);
  if (!productId) {
    throw new Error("Invalid .product.json: productId must be a valid UUID");
  }

  return {
    version,
    productId,
  };
}

async function fileExists(p: string): Promise<boolean> {
  try {
    await readFile(p, "utf8");
    return true;
  } catch {
    return false;
  }
}

async function findUpForFile(startDir: string, relPath: string): Promise<string | null> {
  let dir = path.resolve(startDir);
  while (true) {
    const candidate = path.join(dir, relPath);
    if (await fileExists(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

export async function loadRepoProductContext(
  startDir = process.cwd(),
): Promise<LoadedRepoProductContext | null> {
  if (cached) return cached;

  const filePath = await findUpForFile(startDir, ".product.json");
  if (!filePath) return null;

  const repoRoot = path.dirname(filePath); // .product.json is at repo root
  const raw = JSON.parse(await readFile(filePath, "utf8"));
  const context = parseRepoProductContext(raw);

  cached = { repoRoot, filePath, context };
  return cached;
}
