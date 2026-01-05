import { and, eq, inArray } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  initiatives,
  initiativeWorkflows,
  requirements,
  sliceRequirements,
  slices,
  sliceWorkflowSteps,
  workflowCards,
  workflowSteps,
} from "../schema/tables";
import { ServiceError } from "./errors";
import type { SliceService } from "./types";
import type { NoteItem } from "../schemas/slices";

export function createSliceService(db: AppDatabase): SliceService {
  return {
    async upsertSlice(input) {

      const [initiative] = await db
        .select({ id: initiatives.id })
        .from(initiatives)
        .where(eq(initiatives.id, input.initiativeId))
        .limit(1);

      if (!initiative) {
        throw new ServiceError("NOT_FOUND", "Initiative not found", {
          initiativeId: input.initiativeId,
        });
      }

      const [row] = await db
        .insert(slices)
        .values({
          initiativeId: input.initiativeId,
          key: input.slice.key,
          status: input.slice.status,
          maturityTag: input.slice.maturityTag,
          demo: input.slice.demo,
          includedSummary: input.slice.includedSummary,
          backendScope: input.slice.backendScope,
          dataScope: input.slice.dataScope,
          integrations: input.slice.integrations,
          observability: input.slice.observability,
          rollout: input.slice.rollout,
          rollback: input.slice.rollback,
          exclusions: input.slice.exclusions as NoteItem[],
          dod: input.slice.dod as NoteItem[],
        })
        .onConflictDoUpdate({
          target: [slices.initiativeId, slices.key],
          set: {
            status: input.slice.status,
            maturityTag: input.slice.maturityTag,
            demo: input.slice.demo,
            includedSummary: input.slice.includedSummary,
            backendScope: input.slice.backendScope,
            dataScope: input.slice.dataScope,
            integrations: input.slice.integrations,
            observability: input.slice.observability,
            rollout: input.slice.rollout,
            rollback: input.slice.rollback,
            exclusions: input.slice.exclusions as NoteItem[],
            dod: input.slice.dod as NoteItem[],
            updatedAt: new Date().toISOString(),
          },
        })
        .returning({ id: slices.id });

      return { sliceId: row!.id };
    },

    async setSliceStatus(input) {
      const [row] = await db
        .update(slices)
        .set({ status: input.status, updatedAt: new Date().toISOString() })
        .where(eq(slices.id, input.sliceId))
        .returning({ id: slices.id });

      if (!row) {
        throw new ServiceError("NOT_FOUND", "Slice not found", { sliceId: input.sliceId });
      }
    },

    async setSliceInclusions(input) {

      return db.transaction(async (tx) => {
        const [sliceRow] = await tx
          .select({
            sliceId: slices.id,
            initiativeId: slices.initiativeId,
            productId: initiatives.productId,
          })
          .from(slices)
          .innerJoin(initiatives, eq(initiatives.id, slices.initiativeId))
          .where(eq(slices.id, input.sliceId))
          .limit(1);

        if (!sliceRow) {
          throw new ServiceError("NOT_FOUND", "Slice not found", { sliceId: input.sliceId });
        }

        const requirementIdsByKey = new Map<string, string>();
        if (input.requirementKeys.length > 0) {
          const reqRows = await tx
            .select({ id: requirements.id, key: requirements.key })
            .from(requirements)
            .where(
              and(
                eq(requirements.productId, sliceRow.productId),
                inArray(requirements.key, input.requirementKeys),
              ),
            );

          for (const r of reqRows) requirementIdsByKey.set(r.key, r.id);

          const missing = input.requirementKeys.filter((k) => !requirementIdsByKey.has(k));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown requirement key(s)", {
              missingKeys: missing,
            });
          }
        }

        if (input.workflowStepIds.length > 0) {
          const stepRows = await tx
            .select({
              id: workflowSteps.id,
              initiativeId: initiativeWorkflows.initiativeId,
            })
            .from(workflowSteps)
            .innerJoin(workflowCards, eq(workflowCards.id, workflowSteps.workflowCardId))
            .innerJoin(initiativeWorkflows, eq(initiativeWorkflows.id, workflowCards.workflowId))
            .where(inArray(workflowSteps.id, input.workflowStepIds));

          const foundSteps = new Set(stepRows.map((r) => r.id));
          const missing = input.workflowStepIds.filter((id) => !foundSteps.has(id));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown workflow step id(s)", {
              missingIds: missing,
            });
          }

          const wrongInitiative = stepRows.filter((r) => r.initiativeId !== sliceRow.initiativeId);
          if (wrongInitiative.length > 0) {
            throw new ServiceError(
              "INVARIANT_VIOLATION",
              "Workflow step(s) do not belong to slice initiative",
              { workflowStepIds: wrongInitiative.map((r) => r.id) },
            );
          }
        }

        await tx.delete(sliceRequirements).where(eq(sliceRequirements.sliceId, sliceRow.sliceId));
        await tx
          .delete(sliceWorkflowSteps)
          .where(eq(sliceWorkflowSteps.sliceId, sliceRow.sliceId));

        if (input.requirementKeys.length > 0) {
          await tx.insert(sliceRequirements).values(
            input.requirementKeys.map((k) => ({
              sliceId: sliceRow.sliceId,
              requirementId: requirementIdsByKey.get(k)!,
            })),
          );
        }

        if (input.workflowStepIds.length > 0) {
          await tx.insert(sliceWorkflowSteps).values(
            input.workflowStepIds.map((id) => ({
              sliceId: sliceRow.sliceId,
              workflowStepId: id,
            })),
          );
        }

        return {
          requirements: input.requirementKeys.length,
          workflowSteps: input.workflowStepIds.length,
        };
      });
    },
  };
}
