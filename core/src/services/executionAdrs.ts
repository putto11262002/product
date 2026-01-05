import { and, eq, max } from "drizzle-orm";
import type { AppDatabase } from "../db";
import { executionAdrOptions, executionAdrs, sliceBuildSheets, slices, initiatives } from "../schema/tables";
import { ServiceError } from "./errors";
import type { ExecutionAdrService } from "./types";
import type { NoteItem, SourceItem } from "../schemas/execution";

export function createExecutionAdrService(db: AppDatabase): ExecutionAdrService {
  return {
    async requestExecutionAdr(input) {

      return db.transaction(async (tx) => {
        const [scope] = await tx
          .select({
            productId: initiatives.productId,
            initiativeId: initiatives.id,
            sliceId: slices.id,
            buildSheetId: sliceBuildSheets.id,
          })
          .from(sliceBuildSheets)
          .innerJoin(slices, eq(slices.id, sliceBuildSheets.sliceId))
          .innerJoin(initiatives, eq(initiatives.id, slices.initiativeId))
          .where(eq(sliceBuildSheets.id, input.buildSheetId))
          .limit(1);

        if (!scope) {
          throw new ServiceError("NOT_FOUND", "Build sheet not found", { buildSheetId: input.buildSheetId });
        }

        const [existing] = await tx
          .select({ id: executionAdrs.id, buildSheetId: executionAdrs.buildSheetId })
          .from(executionAdrs)
          .where(and(eq(executionAdrs.productId, scope.productId), eq(executionAdrs.key, input.key)))
          .limit(1);

        if (existing && existing.buildSheetId !== input.buildSheetId) {
          throw new ServiceError("VALIDATION", "ADR key already used for a different build sheet", {
            key: input.key,
            existingExecutionAdrId: existing.id,
            existingBuildSheetId: existing.buildSheetId,
            requestedBuildSheetId: input.buildSheetId,
          });
        }

        const [row] = await tx
          .insert(executionAdrs)
          .values({
            productId: scope.productId,
            initiativeId: scope.initiativeId,
            sliceId: scope.sliceId,
            buildSheetId: input.buildSheetId,
            key: input.key,
            title: input.title,
            status: "pending",
            question: input.question,
            contextMarkdown: input.contextMarkdown,
            tags: input.tags,
            createdBy: input.createdBy,
          })
          .onConflictDoUpdate({
            target: [executionAdrs.productId, executionAdrs.key],
            set: {
              title: input.title,
              question: input.question,
              contextMarkdown: input.contextMarkdown,
              tags: input.tags,
              updatedAt: new Date().toISOString(),
            },
          })
          .returning({ id: executionAdrs.id });

        return { executionAdrId: row!.id };
      });
    },

    async addExecutionAdrOption(input) {

      return db.transaction(async (tx) => {
        const [adr] = await tx
          .select({ id: executionAdrs.id })
          .from(executionAdrs)
          .where(eq(executionAdrs.id, input.executionAdrId))
          .limit(1);
        if (!adr) throw new ServiceError("NOT_FOUND", "Execution ADR not found", { executionAdrId: input.executionAdrId });

        const sortOrder =
          typeof input.option.sortOrder === "number"
            ? input.option.sortOrder
            : (() => {
                return tx
                  .select({ maxSort: max(executionAdrOptions.sortOrder) })
                  .from(executionAdrOptions)
                  .where(eq(executionAdrOptions.executionAdrId, input.executionAdrId))
                  .then(([r]) => (r?.maxSort ?? -1) + 1);
              })();

        const resolvedSortOrder = await sortOrder;

        const [row] = await tx
          .insert(executionAdrOptions)
          .values({
            executionAdrId: input.executionAdrId,
            key: input.option.key,
            title: input.option.title,
            proposalMarkdown: input.option.proposalMarkdown,
            sources: input.option.sources as SourceItem[],
            pros: input.option.pros as NoteItem[],
            cons: input.option.cons as NoteItem[],
            risks: input.option.risks as NoteItem[],
            recommended: input.option.recommended,
            sortOrder: resolvedSortOrder,
          })
          .returning({ id: executionAdrOptions.id });

        await tx
          .update(executionAdrs)
          .set({ updatedAt: new Date().toISOString() })
          .where(eq(executionAdrs.id, input.executionAdrId));

        return { optionId: row!.id };
      });
    },

    async approveExecutionAdr(input) {

      await db.transaction(async (tx) => {
        const [opt] = await tx
          .select({ id: executionAdrOptions.id, executionAdrId: executionAdrOptions.executionAdrId })
          .from(executionAdrOptions)
          .where(eq(executionAdrOptions.id, input.approvedOptionId))
          .limit(1);
        if (!opt) {
          throw new ServiceError("NOT_FOUND", "Execution ADR option not found", { optionId: input.approvedOptionId });
        }
        if (opt.executionAdrId !== input.executionAdrId) {
          throw new ServiceError("INVARIANT_VIOLATION", "Option does not belong to execution ADR", {
            executionAdrId: input.executionAdrId,
            optionId: input.approvedOptionId,
          });
        }

        const [row] = await tx
          .update(executionAdrs)
          .set({
            status: "approved",
            approvedOptionId: input.approvedOptionId,
            approvedBy: input.approvedBy,
            approvedAt: new Date().toISOString(),
            decisionMarkdown: input.decisionMarkdown,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(executionAdrs.id, input.executionAdrId))
          .returning({ id: executionAdrs.id });

        if (!row) throw new ServiceError("NOT_FOUND", "Execution ADR not found", { executionAdrId: input.executionAdrId });
      });
    },

    async reconcileExecutionAdr(input) {

      await db.transaction(async (tx) => {
        const [adr] = await tx
          .select({ id: executionAdrs.id, status: executionAdrs.status, approvedOptionId: executionAdrs.approvedOptionId })
          .from(executionAdrs)
          .where(eq(executionAdrs.id, input.executionAdrId))
          .limit(1);
        if (!adr) throw new ServiceError("NOT_FOUND", "Execution ADR not found", { executionAdrId: input.executionAdrId });
        if (adr.status !== "approved" || !adr.approvedOptionId) {
          throw new ServiceError("VALIDATION", "Execution ADR must be approved before it can be reconciled", {
            executionAdrId: input.executionAdrId,
          });
        }

        await tx
          .update(executionAdrs)
          .set({
            reconciledAt: new Date().toISOString(),
            reconciledBy: input.reconciledBy,
            reconciledRef: input.reconciledRef,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(executionAdrs.id, input.executionAdrId));
      });
    },
  };
}
