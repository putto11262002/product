import { and, eq, inArray } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  initiatives,
  initiativeWorkflows,
  requirements,
  sliceBuildSheets,
  sliceStories,
  sliceStoryRequirements,
  sliceStoryWorkflowSteps,
  slices,
  sliceTasks,
  workflowCards,
  workflowSteps,
} from "../schema/tables";
import type { SliceTaskCategory, SliceTaskStatus } from "../schema/enums";
import { ServiceError } from "./errors";
import type { BuildSheetService } from "./types";
import type { NoteItem } from "../schemas/buildSheets";
import { ensureBuildSheet } from "./utils/buildSheetHelpers";

export function createBuildSheetService(db: AppDatabase): BuildSheetService {
  return {
    async initBuildSheet(input) {
      return db.transaction(async (tx) => {
        const [sliceRow] = await tx
          .select({ id: slices.id })
          .from(slices)
          .where(eq(slices.id, input.sliceId))
          .limit(1);
        if (!sliceRow) throw new ServiceError("NOT_FOUND", "Slice not found", { sliceId: input.sliceId });

        const buildSheetId = await ensureBuildSheet(tx, input.sliceId);
        return { buildSheetId };
      });
    },

    async setBuildSheetMeta(input) {
      await db.transaction(async (tx) => {
        const buildSheetId = await ensureBuildSheet(tx, input.sliceId);
        await tx
          .update(sliceBuildSheets)
          .set({
            decisionBullets: input.decisionBullets as NoteItem[],
            risks: input.risks as NoteItem[],
            updatedAt: new Date().toISOString(),
          })
          .where(eq(sliceBuildSheets.id, buildSheetId));
      });
    },

    async setBuildSheetStories(input) {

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

        if (!sliceRow) throw new ServiceError("NOT_FOUND", "Slice not found", { sliceId: input.sliceId });

        const buildSheetId = await ensureBuildSheet(tx, sliceRow.sliceId);

        const allRequirementKeys = new Set<string>();
        const allStepIds = new Set<string>();

        for (const story of input.stories) {
          for (const k of story.requirementKeys) allRequirementKeys.add(k);
          for (const id of story.workflowStepIds) allStepIds.add(id);
        }

        const requirementIdByKey = new Map<string, string>();
        if (allRequirementKeys.size > 0) {
          const keys = [...allRequirementKeys];
          const rows = await tx
            .select({ id: requirements.id, key: requirements.key })
            .from(requirements)
            .where(and(eq(requirements.productId, sliceRow.productId), inArray(requirements.key, keys)));

          for (const r of rows) requirementIdByKey.set(r.key, r.id);
          const missing = keys.filter((k) => !requirementIdByKey.has(k));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown requirement key(s)", { missingKeys: missing });
          }
        }

        if (allStepIds.size > 0) {
          const ids = [...allStepIds];
          const rows = await tx
            .select({ id: workflowSteps.id, initiativeId: initiativeWorkflows.initiativeId })
            .from(workflowSteps)
            .innerJoin(workflowCards, eq(workflowCards.id, workflowSteps.workflowCardId))
            .innerJoin(initiativeWorkflows, eq(initiativeWorkflows.id, workflowCards.workflowId))
            .where(inArray(workflowSteps.id, ids));

          const found = new Set(rows.map((r) => r.id));
          const missing = ids.filter((id) => !found.has(id));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown workflow step id(s)", { missingIds: missing });
          }

          const wrongInitiative = rows.filter((r) => r.initiativeId !== sliceRow.initiativeId);
          if (wrongInitiative.length > 0) {
            throw new ServiceError(
              "INVARIANT_VIOLATION",
              "Workflow step(s) do not belong to slice initiative",
              { workflowStepIds: wrongInitiative.map((r) => r.id) },
            );
          }
        }

        const existingStories = await tx
          .select({ id: sliceStories.id })
          .from(sliceStories)
          .where(eq(sliceStories.buildSheetId, buildSheetId));
        const existingStoryIds = existingStories.map((s) => s.id);

        if (existingStoryIds.length > 0) {
          await tx.delete(sliceTasks).where(inArray(sliceTasks.storyId, existingStoryIds));
          await tx
            .delete(sliceStoryRequirements)
            .where(inArray(sliceStoryRequirements.storyId, existingStoryIds));
          await tx
            .delete(sliceStoryWorkflowSteps)
            .where(inArray(sliceStoryWorkflowSteps.storyId, existingStoryIds));
          await tx.delete(sliceStories).where(inArray(sliceStories.id, existingStoryIds));
        }

        if (input.stories.length === 0) return { stories: 0 };

        const insertedStories = await tx
          .insert(sliceStories)
          .values(
            input.stories.map((s) => ({
              buildSheetId,
              key: s.key,
              title: s.title,
              description: s.description,
              acceptanceCriteria: s.acceptanceCriteria,
              sortOrder: s.sortOrder,
            })),
          )
          .returning({ id: sliceStories.id, sortOrder: sliceStories.sortOrder });

        const storyIdBySortOrder = new Map(insertedStories.map((s) => [s.sortOrder, s.id]));

        const requirementLinks: { storyId: string; requirementId: string }[] = [];
        const stepLinks: { storyId: string; workflowStepId: string }[] = [];
        const taskRows: { storyId: string; category: SliceTaskCategory; title: string; status: SliceTaskStatus; sortOrder: number }[] =
          [];

        for (const story of input.stories) {
          const storyId = storyIdBySortOrder.get(story.sortOrder);
          if (!storyId) throw new ServiceError("INVARIANT_VIOLATION", "Failed to map inserted story ids");

          for (const k of story.requirementKeys) {
            requirementLinks.push({ storyId, requirementId: requirementIdByKey.get(k)! });
          }
          for (const stepId of story.workflowStepIds) {
            stepLinks.push({ storyId, workflowStepId: stepId });
          }
          for (const task of story.tasks) {
            taskRows.push({
              storyId,
              category: task.category,
              title: task.title,
              status: task.status,
              sortOrder: task.sortOrder,
            });
          }
        }

        if (requirementLinks.length > 0) {
          await tx.insert(sliceStoryRequirements).values(requirementLinks);
        }
        if (stepLinks.length > 0) {
          await tx.insert(sliceStoryWorkflowSteps).values(stepLinks);
        }
        if (taskRows.length > 0) {
          await tx.insert(sliceTasks).values(taskRows);
        }

        return { stories: insertedStories.length };
      });
    },
  };
}
