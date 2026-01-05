import { eq } from "drizzle-orm";
import { sliceBuildSheets } from "../../schema/tables";
import { ServiceError } from "../errors";
import type { AppDatabase } from "../../db";

type DbTransaction = Parameters<Parameters<AppDatabase["transaction"]>[0]>[0];

/**
 * Ensures a build sheet exists for the given slice, creating one if necessary.
 * Handles race conditions by using onConflictDoNothing and retrying.
 *
 * @param tx - Database transaction
 * @param sliceId - The slice ID to ensure a build sheet for
 * @returns The build sheet ID
 * @throws ServiceError if build sheet cannot be initialized
 */
export async function ensureBuildSheet(tx: DbTransaction, sliceId: string): Promise<string> {
  // First, check if build sheet already exists
  const [row] = await tx
    .select({ id: sliceBuildSheets.id })
    .from(sliceBuildSheets)
    .where(eq(sliceBuildSheets.sliceId, sliceId))
    .limit(1);
  if (row) return row.id;

  // Try to insert a new build sheet, ignoring conflicts
  const [inserted] = await tx
    .insert(sliceBuildSheets)
    .values({ sliceId })
    .onConflictDoNothing()
    .returning({ id: sliceBuildSheets.id });
  if (inserted) return inserted.id;

  // If insert returned nothing (due to race condition), query again
  const [row2] = await tx
    .select({ id: sliceBuildSheets.id })
    .from(sliceBuildSheets)
    .where(eq(sliceBuildSheets.sliceId, sliceId))
    .limit(1);
  if (!row2) throw new ServiceError("INVARIANT_VIOLATION", "Failed to initialize build sheet");
  return row2.id;
}
