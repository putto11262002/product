// Services factory - provides access to @sabai/product services
import { createServices, destroyServices, type Services } from "@sabai/product";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

let services: Services | null = null;
let envLoaded = false;

/**
 * Loads environment variables from ~/.product/.env
 * This ensures the CLI can find Turso credentials when run from any directory.
 */
async function loadEnv(): Promise<void> {
  if (envLoaded) return;

  const homeDir = process.env.HOME ?? process.env.USERPROFILE ?? "~";
  const envPath = join(homeDir, ".product", ".env");

  try {
    const envContent = await readFile(envPath, "utf-8");
    envContent.split('\n').forEach(line => {
      const trimmedLine = line.trim();
      // Skip empty lines and comments
      if (!trimmedLine || trimmedLine.startsWith('#')) return;

      const [key, ...valueParts] = trimmedLine.split('=');
      if (key && valueParts.length > 0) {
        const value = valueParts.join('=').trim();
        if (value) {
          process.env[key.trim()] = value;
        }
      }
    });
    envLoaded = true;
  } catch (error) {
    // .env doesn't exist yet, that's ok - will use defaults
    envLoaded = true;
  }
}

export async function getServices(): Promise<Services> {
  if (services) return services;

  // Load environment from home directory
  await loadEnv();

  const homeDir = process.env.HOME ?? process.env.USERPROFILE ?? "~";
  const dbPath = process.env.TURSO_DATABASE_URL ||
                 process.env.PRODUCT_DB_PATH ||
                 `${homeDir}/.product/sqlite.db`;

  services = createServices(dbPath);
  return services;
}

export function cleanup(): void {
  destroyServices();
  services = null;
}

// Re-export service types for convenience
export type { Services } from "@sabai/product";
