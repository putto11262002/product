import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";
import type { AppDatabase } from "../db";
import {
  decisionRefs,
  decisionResolutions,
  decisions,
  executionAdrOptions,
  executionAdrs,
  executionPlans,
  initiativeRequirements,
  initiatives,
  initiativeWorkflows,
  outcomes,
  productBriefs,
  products,
  requirements,
  executionRuns,
  executionRunEvents,
  sliceBuildSheets,
  sliceRequirements,
  slices,
  sliceStories,
  sliceStoryRequirements,
  sliceStoryWorkflowSteps,
  sliceTasks,
  sliceWorkflowSteps,
  workflowCards,
  workflowRequirements,
  workflowStepFailures,
  workflowStepRequirements,
  workflowSteps,
  releaseOpsNotes,
  releaseOpsNoteEntries,
} from "../schema/tables";
import type { ReadService } from "./types";

export function createReadService(db: AppDatabase): ReadService {
  return {
    async listProducts(input) {
      const limit = input?.limit ?? 100;
      return db
        .select({ id: products.id, name: products.name })
        .from(products)
        .orderBy(desc(products.createdAt))
        .limit(limit);
    },

    async listInitiatives(input) {
      const limit = input.limit ?? 100;
      return db
        .select({ id: initiatives.id, key: initiatives.key, name: initiatives.name, status: initiatives.status })
        .from(initiatives)
        .where(eq(initiatives.productId, input.productId))
        .orderBy(desc(initiatives.createdAt))
        .limit(limit);
    },

    async listRequirements(input) {
      const limit = input.limit ?? 100;
      const includeDeprecated = input.includeDeprecated ?? true;

      const whereClauses = [eq(requirements.productId, input.productId)];
      if (input.kind) whereClauses.push(eq(requirements.kind, input.kind));
      if (!includeDeprecated) whereClauses.push(isNull(requirements.deprecatedAt));

      return db
        .select({
          id: requirements.id,
          key: requirements.key,
          kind: requirements.kind,
          statement: requirements.statement,
          deprecatedAt: requirements.deprecatedAt,
        })
        .from(requirements)
        .where(and(...whereClauses))
        .orderBy(asc(requirements.key))
        .limit(limit);
    },

    async getRequirement(input) {

      if (input.requirementId) {
        const [row] = await db
          .select()
          .from(requirements)
          .where(eq(requirements.id, input.requirementId))
          .limit(1);
        return row ?? null;
      }

      const [row] = await db
        .select()
        .from(requirements)
        .where(and(eq(requirements.productId, input.productId!), eq(requirements.key, input.key!)))
        .limit(1);

      return row ?? null;
    },

    async getInitiativeLayer1(input) {

      const [initiativeRow] = await db
        .select({
          id: initiatives.id,
          key: initiatives.key,
          name: initiatives.name,
          status: initiatives.status,
          productId: initiatives.productId,
        })
        .from(initiatives)
        .where(eq(initiatives.id, input.initiativeId))
        .limit(1);

      if (!initiativeRow) return null;

      const [brief] = await db
        .select()
        .from(productBriefs)
        .where(eq(productBriefs.initiativeId, initiativeRow.id))
        .limit(1);

      const outcomeRows = brief
        ? await db
            .select()
            .from(outcomes)
            .where(eq(outcomes.productBriefId, brief.id))
            .orderBy(asc(outcomes.sortOrder))
        : [];

      const targeted = await db
        .select({
          key: requirements.key,
          kind: requirements.kind,
          notes: initiativeRequirements.notes,
        })
        .from(initiativeRequirements)
        .innerJoin(requirements, eq(requirements.id, initiativeRequirements.requirementId))
        .where(eq(initiativeRequirements.initiativeId, initiativeRow.id))
        .orderBy(asc(requirements.key));

      return {
        initiative: initiativeRow,
        brief: brief ?? null,
        outcomes: outcomeRows,
        targetedRequirements: targeted,
      };
    },

    async listWorkflows(input) {
      const limit = input.limit ?? 100;
      return db
        .select({ id: initiativeWorkflows.id, key: initiativeWorkflows.key, name: initiativeWorkflows.name, status: initiativeWorkflows.status })
        .from(initiativeWorkflows)
        .where(eq(initiativeWorkflows.initiativeId, input.initiativeId))
        .orderBy(asc(initiativeWorkflows.key))
        .limit(limit);
    },

    async getWorkflow(input) {

      const [workflowRow] = await db.select().from(initiativeWorkflows).where(eq(initiativeWorkflows.id, input.workflowId)).limit(1);
      if (!workflowRow) return null;

      const [card] = await db
        .select()
        .from(workflowCards)
        .where(eq(workflowCards.workflowId, workflowRow.id))
        .orderBy(desc(workflowCards.isActive), desc(workflowCards.version))
        .limit(1);

      if (!card || !card.isActive) {
        return { workflow: workflowRow, activeCard: null };
      }

      const workflowReqs = await db
        .select({ key: requirements.key })
        .from(workflowRequirements)
        .innerJoin(requirements, eq(requirements.id, workflowRequirements.requirementId))
        .where(eq(workflowRequirements.workflowId, workflowRow.id))
        .orderBy(asc(requirements.key));

      const stepRows = await db
        .select()
        .from(workflowSteps)
        .where(eq(workflowSteps.workflowCardId, card.id))
        .orderBy(asc(workflowSteps.stepNumber));

      const stepIds = stepRows.map((s) => s.id);

      const failures = stepIds.length
        ? await db
            .select()
            .from(workflowStepFailures)
            .where(inArray(workflowStepFailures.workflowStepId, stepIds))
            .orderBy(asc(workflowStepFailures.sortOrder))
        : [];

      const stepReqs = stepIds.length
        ? await db
            .select({ stepId: workflowStepRequirements.workflowStepId, key: requirements.key })
            .from(workflowStepRequirements)
            .innerJoin(requirements, eq(requirements.id, workflowStepRequirements.requirementId))
            .where(inArray(workflowStepRequirements.workflowStepId, stepIds))
            .orderBy(asc(requirements.key))
        : [];

      const reqByStep = new Map<string, string[]>();
      for (const r of stepReqs) {
        const list = reqByStep.get(r.stepId) ?? [];
        list.push(r.key);
        reqByStep.set(r.stepId, list);
      }

      const failuresByStep = new Map<string, Array<typeof workflowStepFailures.$inferSelect>>();
      for (const f of failures) {
        const list = failuresByStep.get(f.workflowStepId) ?? [];
        list.push(f);
        failuresByStep.set(f.workflowStepId, list);
      }

      return {
        workflow: workflowRow,
        activeCard: {
          ...card,
          requirementKeys: workflowReqs.map((r) => r.key),
          steps: stepRows.map((s) => ({
            ...s,
            failures: failuresByStep.get(s.id) ?? [],
            requirementKeys: reqByStep.get(s.id) ?? [],
          })),
        },
      };
    },

    async listSlices(input) {
      const limit = input.limit ?? 100;
      return db
        .select({ id: slices.id, key: slices.key, status: slices.status, maturityTag: slices.maturityTag })
        .from(slices)
        .where(eq(slices.initiativeId, input.initiativeId))
        .orderBy(desc(slices.createdAt))
        .limit(limit);
    },

    async getSlice(input) {
      const [sliceRow] = await db.select().from(slices).where(eq(slices.id, input.sliceId)).limit(1);
      if (!sliceRow) return null;

      const reqRows = await db
        .select({ key: requirements.key })
        .from(sliceRequirements)
        .innerJoin(requirements, eq(requirements.id, sliceRequirements.requirementId))
        .where(eq(sliceRequirements.sliceId, sliceRow.id))
        .orderBy(asc(requirements.key));

      const stepRows = await db
        .select({ id: sliceWorkflowSteps.workflowStepId })
        .from(sliceWorkflowSteps)
        .where(eq(sliceWorkflowSteps.sliceId, sliceRow.id))
        .orderBy(asc(sliceWorkflowSteps.workflowStepId));

      const [buildSheet] = await db
        .select({ id: sliceBuildSheets.id })
        .from(sliceBuildSheets)
        .where(eq(sliceBuildSheets.sliceId, sliceRow.id))
        .limit(1);

      return {
        slice: sliceRow,
        requirementKeys: reqRows.map((r) => r.key),
        workflowStepIds: stepRows.map((r) => r.id),
        buildSheetId: buildSheet?.id ?? null,
      };
    },

    async getBuildSheet(input) {

      const [buildSheet] = await db
        .select()
        .from(sliceBuildSheets)
        .where(eq(sliceBuildSheets.sliceId, input.sliceId))
        .limit(1);
      if (!buildSheet) return null;

      const stories = await db
        .select()
        .from(sliceStories)
        .where(eq(sliceStories.buildSheetId, buildSheet.id))
        .orderBy(asc(sliceStories.sortOrder));

      const storyIds = stories.map((s) => s.id);
      if (storyIds.length === 0) return { buildSheet, stories: [] };

      const taskRows = await db
        .select()
        .from(sliceTasks)
        .where(inArray(sliceTasks.storyId, storyIds))
        .orderBy(asc(sliceTasks.category), asc(sliceTasks.sortOrder));

      const reqLinks = await db
        .select({ storyId: sliceStoryRequirements.storyId, key: requirements.key })
        .from(sliceStoryRequirements)
        .innerJoin(requirements, eq(requirements.id, sliceStoryRequirements.requirementId))
        .where(inArray(sliceStoryRequirements.storyId, storyIds))
        .orderBy(asc(requirements.key));

      const stepLinks = await db
        .select({ storyId: sliceStoryWorkflowSteps.storyId, workflowStepId: sliceStoryWorkflowSteps.workflowStepId })
        .from(sliceStoryWorkflowSteps)
        .where(inArray(sliceStoryWorkflowSteps.storyId, storyIds))
        .orderBy(asc(sliceStoryWorkflowSteps.workflowStepId));

      const tasksByStory = new Map<string, Array<typeof sliceTasks.$inferSelect>>();
      for (const t of taskRows) {
        const list = tasksByStory.get(t.storyId) ?? [];
        list.push(t);
        tasksByStory.set(t.storyId, list);
      }

      const reqByStory = new Map<string, string[]>();
      for (const r of reqLinks) {
        const list = reqByStory.get(r.storyId) ?? [];
        list.push(r.key);
        reqByStory.set(r.storyId, list);
      }

      const stepsByStory = new Map<string, string[]>();
      for (const s of stepLinks) {
        const list = stepsByStory.get(s.storyId) ?? [];
        list.push(s.workflowStepId);
        stepsByStory.set(s.storyId, list);
      }

      return {
        buildSheet,
        stories: stories.map((s) => ({
          ...s,
          requirementKeys: reqByStory.get(s.id) ?? [],
          workflowStepIds: stepsByStory.get(s.id) ?? [],
          tasks: tasksByStory.get(s.id) ?? [],
        })),
      };
    },

    async listExecutionPlans(input) {
      const limit = input.limit ?? 100;

      const whereClause =
        typeof input.sliceId === "string"
          ? eq(executionPlans.sliceId, input.sliceId)
          : eq(executionPlans.buildSheetId, input.buildSheetId!);

      return db
        .select({
          id: executionPlans.id,
          title: executionPlans.title,
          status: executionPlans.status,
          approvedAt: executionPlans.approvedAt,
          createdAt: executionPlans.createdAt,
        })
        .from(executionPlans)
        .where(whereClause)
        .orderBy(desc(executionPlans.createdAt))
        .limit(limit);
    },

    async getExecutionPlan(input) {
      const [row] = await db
        .select()
        .from(executionPlans)
        .where(eq(executionPlans.id, input.executionPlanId))
        .limit(1);
      return row ?? null;
    },

    async listExecutionAdrs(input) {
      const limit = input.limit ?? 100;

      const clauses = [];
      if (input.productId) clauses.push(eq(executionAdrs.productId, input.productId));
      if (input.buildSheetId) clauses.push(eq(executionAdrs.buildSheetId, input.buildSheetId));
      if (input.status) clauses.push(eq(executionAdrs.status, input.status));

      return db
        .select({
          id: executionAdrs.id,
          key: executionAdrs.key,
          title: executionAdrs.title,
          status: executionAdrs.status,
          approvedAt: executionAdrs.approvedAt,
          reconciledAt: executionAdrs.reconciledAt,
        })
        .from(executionAdrs)
        .where(and(...clauses))
        .orderBy(desc(executionAdrs.createdAt))
        .limit(limit);
    },

    async getExecutionAdr(input) {
      const [adr] = await db.select().from(executionAdrs).where(eq(executionAdrs.id, input.executionAdrId)).limit(1);
      if (!adr) return null;

      const options = await db
        .select()
        .from(executionAdrOptions)
        .where(eq(executionAdrOptions.executionAdrId, adr.id))
        .orderBy(asc(executionAdrOptions.sortOrder));

      return { adr, options };
    },

    async listExecutionRuns(input) {
      const limit = input.limit ?? 100;
      const whereClauses = [];
      if (input.executionPlanId) whereClauses.push(eq(executionRuns.executionPlanId, input.executionPlanId));
      if (input.status) whereClauses.push(eq(executionRuns.status, input.status));
      const where = whereClauses.length ? and(...whereClauses) : undefined;
      return db
        .select({
          id: executionRuns.id,
          executionPlanId: executionRuns.executionPlanId,
          attempt: executionRuns.attempt,
          status: executionRuns.status,
          prUrl: executionRuns.prUrl,
          branchName: executionRuns.branchName,
          startedAt: executionRuns.startedAt,
          endedAt: executionRuns.endedAt,
        })
        .from(executionRuns)
        .where(where)
        .orderBy(desc(executionRuns.startedAt))
        .limit(limit);
    },

    async getExecutionRun(input) {
      const [run] = await db.select().from(executionRuns).where(eq(executionRuns.id, input.executionRunId)).limit(1);
      if (!run) return null;
      const events = await db
        .select()
        .from(executionRunEvents)
        .where(eq(executionRunEvents.executionRunId, input.executionRunId))
        .orderBy(asc(executionRunEvents.createdAt));
      return { run, events };
    },

    async listAdrs(input) {
      const limit = input.limit ?? 100;
      return db
        .select({ id: decisions.id, key: decisions.key, title: decisions.title, status: decisions.status, approvedAt: decisions.approvedAt })
        .from(decisions)
        .where(eq(decisions.productId, input.productId))
        .orderBy(desc(decisions.createdAt))
        .limit(limit);
    },

    async getAdr(input) {

      const [decision] = await db.select().from(decisions).where(eq(decisions.id, input.decisionId)).limit(1);
      if (!decision) return null;

      const resolutions = await db
        .select()
        .from(decisionResolutions)
        .where(eq(decisionResolutions.decisionId, decision.id))
        .orderBy(asc(decisionResolutions.sortOrder));

      const refsRaw = await db.select().from(decisionRefs).where(eq(decisionRefs.decisionId, decision.id));
      const refs = refsRaw.map((r) => {
        const targetType =
          r.productBriefId
            ? ("brief" as const)
            : r.requirementId
              ? ("requirement" as const)
              : r.workflowId
                ? ("workflow" as const)
                : r.sliceId
                  ? ("slice" as const)
                  : ("build_sheet" as const);
        return { ...r, targetType };
      });

      return { decision, resolutions, refs };
    },

    async listOpsNotes(input) {
      const opsNotesRows = await db
        .select({
          id: releaseOpsNotes.id,
          initiativeId: releaseOpsNotes.initiativeId,
        })
        .from(releaseOpsNotes)
        .where(eq(releaseOpsNotes.initiativeId, input.initiativeId))
        .limit(1);

      if (opsNotesRows.length === 0) return [];

      const opsNotesIds = opsNotesRows.map((row) => row.id);

      const entriesRows = await db
        .select({
          id: releaseOpsNoteEntries.id,
          releaseOpsNotesId: releaseOpsNoteEntries.releaseOpsNotesId,
          kind: releaseOpsNoteEntries.kind,
          title: releaseOpsNoteEntries.title,
          createdAt: releaseOpsNoteEntries.createdAt,
        })
        .from(releaseOpsNoteEntries)
        .where(inArray(releaseOpsNoteEntries.releaseOpsNotesId, opsNotesIds))
        .orderBy(asc(releaseOpsNoteEntries.createdAt));

      const entriesByNotesId = new Map<string, Array<typeof entriesRows[0]>>();
      for (const entry of entriesRows) {
        const list = entriesByNotesId.get(entry.releaseOpsNotesId) ?? [];
        list.push(entry);
        entriesByNotesId.set(entry.releaseOpsNotesId, list);
      }

      return opsNotesRows.map((opsNote) => ({
        id: opsNote.id,
        initiativeId: opsNote.initiativeId,
        entries: (entriesByNotesId.get(opsNote.id) ?? []).map((entry) => ({
          id: entry.id,
          kind: entry.kind,
          title: entry.title,
          createdAt: entry.createdAt,
        })),
      }));
    },
  };
}
