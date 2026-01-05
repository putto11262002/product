import { and, eq, ne, or, isNull } from "drizzle-orm";
import type { AppDatabase } from "../db";
import { executionAdrs, executionPlans, initiatives, sliceBuildSheets, slices } from "../schema/tables";
import { ServiceError } from "./errors";
import type { ExecutionPlanService } from "./types";
import { ensureBuildSheet } from "./utils/buildSheetHelpers";

export function createExecutionPlanService(db: AppDatabase): ExecutionPlanService {
  return {
    async draftExecutionPlan(input) {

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

        if (input.supersedesExecutionPlanId) {
          const [prior] = await tx
            .select({
              id: executionPlans.id,
              buildSheetId: executionPlans.buildSheetId,
            })
            .from(executionPlans)
            .where(eq(executionPlans.id, input.supersedesExecutionPlanId))
            .limit(1);

          if (!prior) {
            throw new ServiceError("VALIDATION", "Unknown supersedesExecutionPlanId", {
              supersedesExecutionPlanId: input.supersedesExecutionPlanId,
            });
          }
          if (prior.buildSheetId !== buildSheetId) {
            throw new ServiceError("INVARIANT_VIOLATION", "supersedesExecutionPlanId is not for this build sheet", {
              supersedesExecutionPlanId: input.supersedesExecutionPlanId,
              buildSheetId,
            });
          }
        }

        const [row] = await tx
          .insert(executionPlans)
          .values({
            productId: sliceRow.productId,
            initiativeId: sliceRow.initiativeId,
            sliceId: sliceRow.sliceId,
            buildSheetId,
            title: input.title,
            planMarkdown: input.planMarkdown,
            status: "draft",
            supersedesExecutionPlanId: input.supersedesExecutionPlanId,
            createdBy: input.createdBy,
          })
          .returning({ id: executionPlans.id });

        return { executionPlanId: row!.id };
      });
    },

    async approveExecutionPlan(input) {

      await db.transaction(async (tx) => {
        const [row] = await tx
          .select({
            id: executionPlans.id,
            buildSheetId: executionPlans.buildSheetId,
            status: executionPlans.status,
          })
          .from(executionPlans)
          .where(eq(executionPlans.id, input.executionPlanId))
          .limit(1);

        if (!row) {
          throw new ServiceError("NOT_FOUND", "Execution plan not found", { executionPlanId: input.executionPlanId });
        }
        if (row.status === "canceled") {
          throw new ServiceError("VALIDATION", "Canceled plans cannot be approved", {
            executionPlanId: input.executionPlanId,
          });
        }

        const blockingAdrs = await tx
          .select({ id: executionAdrs.id, key: executionAdrs.key, status: executionAdrs.status, reconciledAt: executionAdrs.reconciledAt })
          .from(executionAdrs)
          .where(
            and(
              eq(executionAdrs.buildSheetId, row.buildSheetId),
              or(ne(executionAdrs.status, "approved"), isNull(executionAdrs.reconciledAt)),
            ),
          );

        if (blockingAdrs.length > 0) {
          throw new ServiceError("VALIDATION", "Execution plan is blocked by unresolved execution ADR(s)", {
            buildSheetId: row.buildSheetId,
            blocking: blockingAdrs.map((a) => ({
              executionAdrId: a.id,
              key: a.key,
              status: a.status,
              reconciledAt: a.reconciledAt,
            })),
          });
        }

        await tx
          .update(executionPlans)
          .set({
            status: "superseded",
            updatedAt: new Date().toISOString(),
          })
          .where(
            and(
              eq(executionPlans.buildSheetId, row.buildSheetId),
              eq(executionPlans.status, "approved"),
              ne(executionPlans.id, input.executionPlanId),
            ),
          );

        const [updated] = await tx
          .update(executionPlans)
          .set({
            status: "approved",
            approvedBy: input.approvedBy,
            approvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(executionPlans.id, input.executionPlanId))
          .returning({ id: executionPlans.id });

        if (!updated) {
          throw new ServiceError("NOT_FOUND", "Execution plan not found", {
            executionPlanId: input.executionPlanId,
          });
        }
      });
    },

    async cancelExecutionPlan(input) {

      const [row] = await db
        .update(executionPlans)
        .set({
          status: "canceled",
          updatedAt: new Date().toISOString(),
        })
        .where(eq(executionPlans.id, input.executionPlanId))
        .returning({ id: executionPlans.id });

      if (!row) {
        throw new ServiceError("NOT_FOUND", "Execution plan not found", { executionPlanId: input.executionPlanId });
      }
    },
  };
}
