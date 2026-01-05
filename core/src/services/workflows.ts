import { and, eq, inArray, max } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  initiatives,
  initiativeWorkflows,
  requirements,
  workflowCards,
  workflowRequirements,
  workflowStepFailures,
  workflowStepRequirements,
  workflowSteps,
} from "../schema/tables";
import type { WorkflowFailureType } from "../schema/enums";
import { ServiceError } from "./errors";
import type { WorkflowService } from "./types";
import type { NoteItem } from "../schemas/workflows";

function assertUniqueStepNumbers(steps: { stepNumber: number }[]) {
  const seen = new Set<number>();
  for (const step of steps) {
    if (seen.has(step.stepNumber)) {
      throw new ServiceError("VALIDATION", "Duplicate stepNumber in workflow card", {
        stepNumber: step.stepNumber,
      });
    }
    seen.add(step.stepNumber);
  }
}

export function createWorkflowService(db: AppDatabase): WorkflowService {
  return {
    async upsertWorkflow(input) {

      const [row] = await db
        .insert(initiativeWorkflows)
        .values({
          initiativeId: input.initiativeId,
          key: input.workflow.key,
          name: input.workflow.name,
          primaryRole: input.workflow.primaryRole,
          goal: input.workflow.goal,
          tier: input.workflow.tier,
          maturityTarget: input.workflow.maturityTarget,
          owner: input.workflow.owner,
          status: input.workflow.status,
          notes: input.workflow.notes as NoteItem[],
          linkedFrNfr: input.workflow.linkedFrNfr,
        })
        .onConflictDoUpdate({
          target: [initiativeWorkflows.initiativeId, initiativeWorkflows.key],
          set: {
            name: input.workflow.name,
            primaryRole: input.workflow.primaryRole,
            goal: input.workflow.goal,
            tier: input.workflow.tier,
            maturityTarget: input.workflow.maturityTarget,
            owner: input.workflow.owner,
            status: input.workflow.status,
            notes: input.workflow.notes as NoteItem[],
            linkedFrNfr: input.workflow.linkedFrNfr,
            updatedAt: new Date().toISOString(),
          },
        })
        .returning({ id: initiativeWorkflows.id });

      return { workflowId: row!.id };
    },

    async setWorkflowStatus(input) {
      const [row] = await db
        .update(initiativeWorkflows)
        .set({ status: input.status, updatedAt: new Date().toISOString() })
        .where(eq(initiativeWorkflows.id, input.workflowId))
        .returning({ id: initiativeWorkflows.id });

      if (!row) {
        throw new ServiceError("NOT_FOUND", "Workflow not found", {
          workflowId: input.workflowId,
        });
      }
    },

    async publishWorkflowCard(input) {
      assertUniqueStepNumbers(input.card.steps);

      return db.transaction(async (tx) => {
        const [workflowRow] = await tx
          .select({
            workflowId: initiativeWorkflows.id,
            initiativeId: initiativeWorkflows.initiativeId,
            productId: initiatives.productId,
          })
          .from(initiativeWorkflows)
          .innerJoin(initiatives, eq(initiatives.id, initiativeWorkflows.initiativeId))
          .where(eq(initiativeWorkflows.id, input.workflowId))
          .limit(1);

        if (!workflowRow) {
          throw new ServiceError("NOT_FOUND", "Workflow not found", {
            workflowId: input.workflowId,
          });
        }

        const allRequirementKeys = new Set<string>();
        for (const key of input.card.workflowRequirementKeys) allRequirementKeys.add(key);
        for (const step of input.card.steps) {
          for (const key of step.requirementKeys) allRequirementKeys.add(key);
        }

        const requirementIdByKey = new Map<string, string>();

        if (allRequirementKeys.size > 0) {
          const keys = [...allRequirementKeys];
          const reqRows = await tx
            .select({ id: requirements.id, key: requirements.key })
            .from(requirements)
            .where(and(eq(requirements.productId, workflowRow.productId), inArray(requirements.key, keys)));

          for (const r of reqRows) requirementIdByKey.set(r.key, r.id);

          const missing = keys.filter((k) => !requirementIdByKey.has(k));
          if (missing.length > 0) {
            throw new ServiceError("VALIDATION", "Unknown requirement key(s)", {
              missingKeys: missing,
            });
          }
        }

        const [versionRow] = await tx
          .select({ maxVersion: max(workflowCards.version) })
          .from(workflowCards)
          .where(eq(workflowCards.workflowId, workflowRow.workflowId));

        const nextVersion = (versionRow?.maxVersion ?? 0) + 1;

        await tx
          .update(workflowCards)
          .set({ isActive: false, updatedAt: new Date().toISOString() })
          .where(eq(workflowCards.workflowId, workflowRow.workflowId));

        const [cardRow] = await tx
          .insert(workflowCards)
          .values({
            workflowId: workflowRow.workflowId,
            version: nextVersion,
            isActive: true,
            summary: input.card.summary,
            proofNotes: input.card.proofNotes as NoteItem[],
          })
          .returning({ id: workflowCards.id });

        if (!cardRow) {
          throw new ServiceError("INVARIANT_VIOLATION", "Failed to create workflow card");
        }

        const insertedSteps = await tx
          .insert(workflowSteps)
          .values(
            input.card.steps.map((s) => ({
              workflowCardId: cardRow.id,
              stepNumber: s.stepNumber,
              title: s.title,
              description: s.description,
              proofNotes: s.proofNotes as NoteItem[],
            })),
          )
          .returning({ id: workflowSteps.id, stepNumber: workflowSteps.stepNumber });

        const stepIdByNumber = new Map(insertedSteps.map((s) => [s.stepNumber, s.id]));

        const workflowRequirementRows =
          input.card.workflowRequirementKeys.length > 0
            ? input.card.workflowRequirementKeys.map((key) => ({
                workflowId: workflowRow.workflowId,
                requirementId: requirementIdByKey.get(key)!,
              }))
            : [];

        if (workflowRequirementRows.length > 0) {
          await tx
            .insert(workflowRequirements)
            .values(workflowRequirementRows)
            .onConflictDoNothing();
        }

        const stepRequirementRows: { workflowStepId: string; requirementId: string }[] = [];
        const failureRows: { workflowStepId: string; type: WorkflowFailureType; behavior: string; sortOrder: number }[] =
          [];

        for (const step of input.card.steps) {
          const stepId = stepIdByNumber.get(step.stepNumber);
          if (!stepId) {
            throw new ServiceError("INVARIANT_VIOLATION", "Failed to map inserted step ids");
          }

          for (const key of step.requirementKeys) {
            stepRequirementRows.push({
              workflowStepId: stepId,
              requirementId: requirementIdByKey.get(key)!,
            });
          }

          for (const f of step.failures) {
            failureRows.push({
              workflowStepId: stepId,
              type: f.type,
              behavior: f.behavior,
              sortOrder: f.sortOrder,
            });
          }
        }

        if (stepRequirementRows.length > 0) {
          await tx
            .insert(workflowStepRequirements)
            .values(stepRequirementRows)
            .onConflictDoNothing();
        }

        if (failureRows.length > 0) {
          await tx.insert(workflowStepFailures).values(failureRows);
        }

        return { workflowCardId: cardRow.id, version: nextVersion };
      });
    },
  };
}
