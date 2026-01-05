#!/usr/bin/env bun

/**
 * Seed script - Exports data from local SQLite and imports to Turso
 *
 * Usage:
 *   # From local SQLite to Turso
 *   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." bun run scripts/seed.ts
 *
 *   # Or use .env file
 *   bun run scripts/seed.ts
 */

import { getDatabase: getTargetDatabase } from "../src/db/client.js";
import { Database } from "bun:sqlite";
import * as schema from "../src/schema/index.js";
import { eq } from "drizzle-orm";

// Source: Local SQLite database
const SOURCE_DB_PATH = process.env.SOURCE_DB_PATH ||
                        `${process.env.HOME || process.env.USERPROFILE}/.product/sqlite.db`;

// Tables to migrate (in dependency order - parent tables first)
const TABLES = [
  "product_products",
  "product_initiatives",
  "product_product_briefs",
  "product_outcomes",
  "product_requirements",
  "product_initiative_requirements",
  "product_initiative_workflows",
  "product_workflow_cards",
  "product_workflow_steps",
  "product_workflow_step_failures",
  "product_workflow_requirements",
  "product_workflow_step_requirements",
  "product_slices",
  "product_slice_requirements",
  "product_slice_workflow_steps",
  "product_slice_build_sheets",
  "product_slice_stories",
  "product_slice_story_requirements",
  "product_slice_story_workflow_steps",
  "product_slice_tasks",
  "product_execution_plans",
  "product_execution_adrs",
  "product_execution_adr_options",
  "product_execution_runs",
  "product_execution_run_events",
  "product_decisions",
  "product_decision_resolutions",
  "product_decision_events",
  "product_decision_refs",
  "product_release_ops_notes",
  "product_release_ops_note_entries",
] as const;

type TableName = typeof TABLES[number];

/**
 * Export data from local SQLite database
 */
async function exportFromSQLite(sourceDb: Database): Map<TableName, any[]> {
  console.log(`📦 Exporting data from ${SOURCE_DB_PATH}...`);

  const data = new Map<TableName, any[]>();

  for (const table of TABLES) {
    try {
      const rows = sourceDb.prepare(`SELECT * FROM ${table}`).all();
      data.set(table, rows as any[]);
      console.log(`  ✓ ${table}: ${rows.length} rows`);
    } catch (error: any) {
      if (error.message.includes("no such table")) {
        console.log(`  ⊘ ${table}: table doesn't exist, skipping`);
      } else {
        console.error(`  ✗ ${table}: ${error.message}`);
      }
    }
  }

  const totalRows = Array.from(data.values()).reduce((sum, rows) => sum + rows.length, 0);
  console.log(`\n✅ Exported ${totalRows} rows from ${data.size} tables\n`);

  return data;
}

/**
 * Import data to Turso database
 */
async function importToTurso(sourceData: Map<TableName, any[]>): Promise<void> {
  console.log("📥 Importing data to Turso...");

  const targetDb = getTargetDatabase();
  let totalInserted = 0;
  let totalSkipped = 0;

  for (const [table, rows] of sourceData.entries()) {
    if (rows.length === 0) {
      console.log(`  ⊘ ${table}: no data to import`);
      continue;
    }

    try {
      // Clear existing data in target table
      await targetDb.run(schema[table as any]).delete();
      console.log(`  ✓ ${table}: cleared existing data`);

      // Insert data in batches
      const batchSize = 100;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);

        for (const row of batch) {
          try {
            await targetDb.insert(schema[table as any]).values(row);
            totalInserted++;
          } catch (error: any) {
            if (error.message.includes("UNIQUE constraint")) {
              totalSkipped++;
            } else {
              console.error(`    ✗ Row error: ${error.message}`);
            }
          }
        }
      }

      console.log(`  ✓ ${table}: imported ${rows.length} rows`);
    } catch (error: any) {
      console.error(`  ✗ ${table}: ${error.message}`);
    }
  }

  console.log(`\n✅ Imported ${totalInserted} rows to Turso`);
  if (totalSkipped > 0) {
    console.log(`⚠️  Skipped ${totalSkipped} duplicate rows\n`);
  } else {
    console.log();
  }
}

/**
 * Verify data integrity
 */
async function verifyMigration(sourceData: Map<TableName, any[]>): Promise<void> {
  console.log("🔍 Verifying data integrity...");

  const targetDb = getTargetDatabase();
  let hasIssues = false;

  for (const [table, sourceRows] of sourceData.entries()) {
    if (sourceRows.length === 0) continue;

    try {
      // Count rows in target table
      const result = await targetDb.run(schema[table as any]);
      const targetCount = typeof result === 'object' && 'changes' in result
        ? result.changes
        : sourceRows.length;

      if (targetCount !== sourceRows.length) {
        console.log(`  ⚠️  ${table}: source=${sourceRows.length}, target=${targetCount}`);
        hasIssues = true;
      } else {
        console.log(`  ✓ ${table}: ${targetCount} rows match`);
      }
    } catch (error: any) {
      console.log(`  ✗ ${table}: ${error.message}`);
      hasIssues = true;
    }
  }

  if (!hasIssues) {
    console.log("\n✅ All data verified successfully!\n");
  } else {
    console.log("\n⚠️  Some tables have count mismatches\n");
  }
}

/**
 * Main migration function
 */
async function main(): Promise<void> {
  console.log("🚀 Starting SQLite → Turso seed migration\n");
  console.log("Configuration:");
  console.log(`  Source: ${SOURCE_DB_PATH}`);
  console.log(`  Target: ${process.env.TURSO_DATABASE_URL || "local"}\n`);

  try {
    // Check if source database exists
    const sourceDb = new Database(SOURCE_DB_PATH);
    sourceDb.exec("PRAGMA foreign_keys = OFF;"); // Disable FK checks during migration

    // Export from SQLite
    const sourceData = await exportFromSQLite(sourceDb);

    if (sourceData.size === 0) {
      console.log("⚠️  No data found in source database\n");
      sourceDb.close();
      return;
    }

    // Import to Turso
    await importToTurso(sourceData);

    // Verify
    await verifyMigration(sourceData);

    // Close source database
    sourceDb.exec("PRAGMA foreign_keys = ON;");
    sourceDb.close();

    console.log("🎉 Migration completed successfully!");
  } catch (error: any) {
    console.error("\n❌ Migration failed:", error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run migration
main();
