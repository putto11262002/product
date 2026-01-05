import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "../schema";

export type AppDatabase = ReturnType<typeof drizzle>;

let db: AppDatabase | null = null;

export function getDatabase(dbPath?: string): AppDatabase {
  if (db) return db;

  // Support both Turso and local SQLite
  const url = process.env.TURSO_DATABASE_URL || dbPath || process.env.DATABASE_PATH || "file:local.db";

  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  db = drizzle(client, { schema });
  return db;
}

export function closeDatabase(): void {
  db = null;
}
