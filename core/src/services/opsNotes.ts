import { eq } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  initiatives,
  releaseOpsNoteEntries,
  releaseOpsNotes,
} from "../schema/tables";
import { ServiceError } from "./errors";
import type { OpsNotesService } from "./types";

type DbTx = Parameters<Parameters<AppDatabase["transaction"]>[0]>[0];

async function ensureOpsNotes(tx: DbTx, initiativeId: string) {
  const [existing] = await tx
    .select({ id: releaseOpsNotes.id })
    .from(releaseOpsNotes)
    .where(eq(releaseOpsNotes.initiativeId, initiativeId))
    .limit(1);
  if (existing) return existing.id;

  const [created] = await tx
    .insert(releaseOpsNotes)
    .values({ initiativeId })
    .onConflictDoNothing()
    .returning({ id: releaseOpsNotes.id });
  if (created) return created.id;

  const [existing2] = await tx
    .select({ id: releaseOpsNotes.id })
    .from(releaseOpsNotes)
    .where(eq(releaseOpsNotes.initiativeId, initiativeId))
    .limit(1);
  if (!existing2) throw new ServiceError("INVARIANT_VIOLATION", "Failed to initialize ops notes");
  return existing2.id;
}

export function createOpsNotesService(db: AppDatabase): OpsNotesService {
  return {
    async initOpsNotes(input) {
      return db.transaction(async (tx) => {
        const [initiative] = await tx
          .select({ id: initiatives.id })
          .from(initiatives)
          .where(eq(initiatives.id, input.initiativeId))
          .limit(1);
        if (!initiative) {
          throw new ServiceError("NOT_FOUND", "Initiative not found", {
            initiativeId: input.initiativeId,
          });
        }

        const releaseOpsNotesId = await ensureOpsNotes(tx, input.initiativeId);
        return { releaseOpsNotesId };
      });
    },

    async appendOpsNoteEntry(input) {
      return db.transaction(async (tx) => {
        const releaseOpsNotesId = await ensureOpsNotes(tx, input.initiativeId);
        const [row] = await tx
          .insert(releaseOpsNoteEntries)
          .values({
            releaseOpsNotesId,
            kind: input.entry.kind,
            title: input.entry.title,
            bodyMarkdown: input.entry.bodyMarkdown,
            data: input.entry.data,
            createdBy: input.entry.createdBy,
          })
          .returning({ id: releaseOpsNoteEntries.id });
        return { entryId: row!.id };
      });
    },
  };
}
