import { and, eq, max } from "drizzle-orm";
import type { AppDatabase } from "../db";
import { executionPlans, executionRunEvents, executionRuns } from "../schema/tables";
import { ServiceError } from "./errors";
import type { ExecutionRunService } from "./types";

export function createExecutionRunService(db: AppDatabase): ExecutionRunService {
  return {
    async startExecutionRun(input) {

      return db.transaction(async (tx) => {
        const [plan] = await tx
          .select({ id: executionPlans.id, status: executionPlans.status })
          .from(executionPlans)
          .where(eq(executionPlans.id, input.executionPlanId))
          .limit(1);
        if (!plan) {
          throw new ServiceError("NOT_FOUND", "Execution plan not found", { executionPlanId: input.executionPlanId });
        }
        if (plan.status !== "approved") {
          throw new ServiceError("VALIDATION", "Execution plan must be approved before starting a run", {
            executionPlanId: input.executionPlanId,
            status: plan.status,
          });
        }

        const [active] = await tx
          .select({ id: executionRuns.id })
          .from(executionRuns)
          .where(and(eq(executionRuns.executionPlanId, input.executionPlanId), eq(executionRuns.status, "active")))
          .limit(1);
        if (active) {
          throw new ServiceError("VALIDATION", "An active execution run already exists for this plan", {
            executionPlanId: input.executionPlanId,
            activeExecutionRunId: active.id,
          });
        }

        const [attemptRow] = await tx
          .select({ maxAttempt: max(executionRuns.attempt) })
          .from(executionRuns)
          .where(eq(executionRuns.executionPlanId, input.executionPlanId));
        const attempt = (attemptRow?.maxAttempt ?? 0) + 1;

        const [row] = await tx
          .insert(executionRuns)
          .values({
            executionPlanId: input.executionPlanId,
            attempt,
            status: "active",
            repoRef: input.repoRef,
            baseBranch: input.baseBranch,
            branchName: input.branchName,
            worktreePath: input.worktreePath,
            prUrl: input.prUrl,
            startedBy: input.startedBy,
          })
          .returning({ id: executionRuns.id });

        const body = [
          `started (attempt ${attempt})`,
          input.branchName ? `branch: ${input.branchName}` : null,
          input.prUrl ? `pr: ${input.prUrl}` : null,
        ]
          .filter(Boolean)
          .join("\n");

        await tx.insert(executionRunEvents).values({
          executionRunId: row!.id,
          type: "status",
          bodyMarkdown: body,
          actor: input.startedBy,
        });

        return { executionRunId: row!.id, attempt };
      });
    },

    async appendRunEvent(input) {

      return db.transaction(async (tx) => {
        const [run] = await tx
          .select({ id: executionRuns.id })
          .from(executionRuns)
          .where(eq(executionRuns.id, input.executionRunId))
          .limit(1);
        if (!run) throw new ServiceError("NOT_FOUND", "Execution run not found", { executionRunId: input.executionRunId });

        const [row] = await tx
          .insert(executionRunEvents)
          .values({
            executionRunId: input.executionRunId,
            type: input.type,
            bodyMarkdown: input.bodyMarkdown,
            actor: input.actor,
          })
          .returning({ id: executionRunEvents.id });

        return { eventId: row!.id };
      });
    },

    async endExecutionRun(input) {

      await db.transaction(async (tx) => {
        const [run] = await tx
          .select({ id: executionRuns.id, status: executionRuns.status })
          .from(executionRuns)
          .where(eq(executionRuns.id, input.executionRunId))
          .limit(1);
        if (!run) throw new ServiceError("NOT_FOUND", "Execution run not found", { executionRunId: input.executionRunId });

        const endedAt = input.status === "merged" || input.status === "closed" || input.status === "canceled"
          ? new Date().toISOString()
          : null;

        await tx
          .update(executionRuns)
          .set({
            status: input.status,
            endedAt: endedAt ?? undefined,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(executionRuns.id, input.executionRunId));

        await tx.insert(executionRunEvents).values({
          executionRunId: input.executionRunId,
          type: "status",
          bodyMarkdown: `status: ${run.status} -> ${input.status}`,
          actor: input.actor,
        });
      });
    },
  };
}
