import { and, eq, inArray, max } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  decisionRefs,
  decisionResolutions,
  decisions,
  initiatives,
  initiativeWorkflows,
  productBriefs,
  requirements,
  sliceBuildSheets,
  slices,
} from "../schema/tables";
import { ServiceError } from "./errors";
import type { DecisionService } from "./types";
import type { NoteItem } from "../schemas/decisions";

export function createDecisionService(db: AppDatabase): DecisionService {
  return {
    async requestAdr(input) {

      const [row] = await db
        .insert(decisions)
        .values({
          productId: input.productId,
          key: input.key,
          title: input.title,
          status: input.status,
          question: input.question,
          contextMarkdown: input.contextMarkdown,
          initiativeId: input.initiativeId,
          sliceId: input.sliceId,
          tags: input.tags,
        })
        .onConflictDoUpdate({
          target: [decisions.productId, decisions.key],
          set: {
            title: input.title,
            status: input.status,
            question: input.question,
            contextMarkdown: input.contextMarkdown,
            initiativeId: input.initiativeId,
            sliceId: input.sliceId,
            tags: input.tags,
            updatedAt: new Date().toISOString(),
          },
        })
        .returning({ id: decisions.id });

      return { decisionId: row!.id };
    },

    async appendResolution(input) {

      return db.transaction(async (tx) => {
        const [decisionRow] = await tx
          .select({ id: decisions.id })
          .from(decisions)
          .where(eq(decisions.id, input.decisionId))
          .limit(1);

        if (!decisionRow) {
          throw new ServiceError("NOT_FOUND", "Decision not found", { decisionId: input.decisionId });
        }

        const sortOrder =
          typeof input.sortOrder === "number"
            ? input.sortOrder
            : (() => {
                return tx
                  .select({ maxSort: max(decisionResolutions.sortOrder) })
                  .from(decisionResolutions)
                  .where(eq(decisionResolutions.decisionId, input.decisionId))
                  .then(([r]) => (r?.maxSort ?? -1) + 1);
              })();

        const resolvedSortOrder = await sortOrder;

        const [row] = await tx
          .insert(decisionResolutions)
          .values({
            decisionId: input.decisionId,
            key: input.key,
            title: input.title,
            proposalMarkdown: input.proposalMarkdown,
            pros: input.pros as NoteItem[],
            cons: input.cons as NoteItem[],
            risks: input.risks as NoteItem[],
            recommended: input.recommended,
            sortOrder: resolvedSortOrder,
          })
          .returning({ id: decisionResolutions.id });

        return { resolutionId: row!.id };
      });
    },

    async approveAdr(input) {

      await db.transaction(async (tx) => {
        const [res] = await tx
          .select({ id: decisionResolutions.id, decisionId: decisionResolutions.decisionId })
          .from(decisionResolutions)
          .where(eq(decisionResolutions.id, input.approvedResolutionId))
          .limit(1);

        if (!res) {
          throw new ServiceError("NOT_FOUND", "Resolution not found", {
            resolutionId: input.approvedResolutionId,
          });
        }
        if (res.decisionId !== input.decisionId) {
          throw new ServiceError("INVARIANT_VIOLATION", "Resolution does not belong to decision", {
            decisionId: input.decisionId,
            resolutionId: input.approvedResolutionId,
          });
        }

        const [row] = await tx
          .update(decisions)
          .set({
            status: "accepted",
            approvedResolutionId: input.approvedResolutionId,
            approvedBy: input.approvedBy,
            approvedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })
          .where(eq(decisions.id, input.decisionId))
          .returning({ id: decisions.id });

        if (!row) throw new ServiceError("NOT_FOUND", "Decision not found", { decisionId: input.decisionId });
      });
    },

    async setAdrRefs(input) {

      return db.transaction(async (tx) => {
        const [decisionRow] = await tx
          .select({ id: decisions.id, productId: decisions.productId })
          .from(decisions)
          .where(eq(decisions.id, input.decisionId))
          .limit(1);

        if (!decisionRow) {
          throw new ServiceError("NOT_FOUND", "Decision not found", { decisionId: input.decisionId });
        }

        const briefIds = input.refs.map((r) => r.productBriefId).filter(Boolean) as string[];
        const requirementIds = input.refs.map((r) => r.requirementId).filter(Boolean) as string[];
        const workflowIds = input.refs.map((r) => r.workflowId).filter(Boolean) as string[];
        const sliceIds = input.refs.map((r) => r.sliceId).filter(Boolean) as string[];
        const buildSheetIds = input.refs.map((r) => r.buildSheetId).filter(Boolean) as string[];

        if (briefIds.length > 0) {
          const rows = await tx
            .select({ id: productBriefs.id, productId: initiatives.productId })
            .from(productBriefs)
            .innerJoin(initiatives, eq(initiatives.id, productBriefs.initiativeId))
            .where(inArray(productBriefs.id, briefIds));
          const found = new Set(rows.map((r) => r.id));
          const missing = briefIds.filter((id) => !found.has(id));
          if (missing.length) throw new ServiceError("VALIDATION", "Unknown product brief id(s)", { missingIds: missing });
          const wrong = rows.filter((r) => r.productId !== decisionRow.productId);
          if (wrong.length) throw new ServiceError("INVARIANT_VIOLATION", "Brief not in decision product", { ids: wrong.map((r) => r.id) });
        }

        if (requirementIds.length > 0) {
          const rows = await tx
            .select({ id: requirements.id, productId: requirements.productId })
            .from(requirements)
            .where(inArray(requirements.id, requirementIds));
          const found = new Set(rows.map((r) => r.id));
          const missing = requirementIds.filter((id) => !found.has(id));
          if (missing.length) throw new ServiceError("VALIDATION", "Unknown requirement id(s)", { missingIds: missing });
          const wrong = rows.filter((r) => r.productId !== decisionRow.productId);
          if (wrong.length) throw new ServiceError("INVARIANT_VIOLATION", "Requirement not in decision product", { ids: wrong.map((r) => r.id) });
        }

        if (workflowIds.length > 0) {
          const rows = await tx
            .select({ id: initiativeWorkflows.id, productId: initiatives.productId })
            .from(initiativeWorkflows)
            .innerJoin(initiatives, eq(initiatives.id, initiativeWorkflows.initiativeId))
            .where(inArray(initiativeWorkflows.id, workflowIds));
          const found = new Set(rows.map((r) => r.id));
          const missing = workflowIds.filter((id) => !found.has(id));
          if (missing.length) throw new ServiceError("VALIDATION", "Unknown workflow id(s)", { missingIds: missing });
          const wrong = rows.filter((r) => r.productId !== decisionRow.productId);
          if (wrong.length) throw new ServiceError("INVARIANT_VIOLATION", "Workflow not in decision product", { ids: wrong.map((r) => r.id) });
        }

        if (sliceIds.length > 0) {
          const rows = await tx
            .select({ id: slices.id, productId: initiatives.productId })
            .from(slices)
            .innerJoin(initiatives, eq(initiatives.id, slices.initiativeId))
            .where(inArray(slices.id, sliceIds));
          const found = new Set(rows.map((r) => r.id));
          const missing = sliceIds.filter((id) => !found.has(id));
          if (missing.length) throw new ServiceError("VALIDATION", "Unknown slice id(s)", { missingIds: missing });
          const wrong = rows.filter((r) => r.productId !== decisionRow.productId);
          if (wrong.length) throw new ServiceError("INVARIANT_VIOLATION", "Slice not in decision product", { ids: wrong.map((r) => r.id) });
        }

        if (buildSheetIds.length > 0) {
          const rows = await tx
            .select({ id: sliceBuildSheets.id, productId: initiatives.productId })
            .from(sliceBuildSheets)
            .innerJoin(slices, eq(slices.id, sliceBuildSheets.sliceId))
            .innerJoin(initiatives, eq(initiatives.id, slices.initiativeId))
            .where(inArray(sliceBuildSheets.id, buildSheetIds));
          const found = new Set(rows.map((r) => r.id));
          const missing = buildSheetIds.filter((id) => !found.has(id));
          if (missing.length) throw new ServiceError("VALIDATION", "Unknown build sheet id(s)", { missingIds: missing });
          const wrong = rows.filter((r) => r.productId !== decisionRow.productId);
          if (wrong.length) throw new ServiceError("INVARIANT_VIOLATION", "Build sheet not in decision product", { ids: wrong.map((r) => r.id) });
        }

        await tx.delete(decisionRefs).where(eq(decisionRefs.decisionId, decisionRow.id));
        if (input.refs.length === 0) return { refs: 0 };

        await tx.insert(decisionRefs).values(
          input.refs.map((r) => ({
            decisionId: decisionRow.id,
            productBriefId: r.productBriefId,
            requirementId: r.requirementId,
            workflowId: r.workflowId,
            sliceId: r.sliceId,
            buildSheetId: r.buildSheetId,
          })),
        );

        return { refs: input.refs.length };
      });
    },
  };
}
