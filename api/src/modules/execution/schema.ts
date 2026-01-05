import { z } from "zod";
import { executionRunStatusValues, decisionStatusValues } from "../../db/schema";
import { NoteItemSchema, SourceItemSchema } from "../../services/schemas";

// Execution Plans
export const listExecutionPlansQuery = z
  .object({
    sliceId: z.string().uuid().optional(),
    buildSheetId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(1000).optional(),
  })
  .superRefine((value, ctx) => {
    const bySlice = typeof value.sliceId === "string";
    const byBuildSheet = typeof value.buildSheetId === "string";
    if (bySlice === byBuildSheet) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide either sliceId OR buildSheetId",
      });
    }
  });

export const getExecutionPlanParams = z.object({
  id: z.string().uuid(),
});

export const draftExecutionPlanInput = z.object({
  sliceId: z.string().uuid(),
  title: z.string().min(1).max(500),
  planMarkdown: z.string().min(1).max(200_000),
  supersedesExecutionPlanId: z.string().uuid().optional(),
  createdBy: z.string().min(1).max(200).optional(),
});

export const approveExecutionPlanInput = z.object({
  approvedBy: z.string().min(1).max(200).optional(),
});

export const cancelExecutionPlanInput = z.object({});

// Execution Runs
export const listExecutionRunsQuery = z.object({
  executionPlanId: z.string().uuid().optional(),
  status: z.enum(executionRunStatusValues).optional(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getExecutionRunParams = z.object({
  id: z.string().uuid(),
});

export const startExecutionRunInput = z.object({
  executionPlanId: z.string().uuid(),
  repoRef: z.string().min(1).max(2000).optional(),
  baseBranch: z.string().min(1).max(500).optional(),
  branchName: z.string().min(1).max(500).optional(),
  worktreePath: z.string().min(1).max(5000).optional(),
  prUrl: z.string().min(1).max(5000).optional(),
  startedBy: z.string().min(1).max(200).optional(),
});

export const setExecutionRunLinksInput = z.object({
  repoRef: z.string().min(1).max(2000).optional(),
  baseBranch: z.string().min(1).max(500).optional(),
  branchName: z.string().min(1).max(500).optional(),
  worktreePath: z.string().min(1).max(5000).optional(),
  prUrl: z.string().min(1).max(5000).optional(),
});

export const setExecutionRunStatusInput = z.object({
  status: z.enum(executionRunStatusValues),
  actor: z.string().min(1).max(200).optional(),
});

export const appendExecutionRunNoteInput = z.object({
  type: z.string().min(1).max(200).default("note"),
  bodyMarkdown: z.string().min(1).max(200_000),
  actor: z.string().min(1).max(200).optional(),
});

// Execution ADRs
export const listExecutionAdrsQuery = z
  .object({
    productId: z.string().uuid().optional(),
    buildSheetId: z.string().uuid().optional(),
    status: z.enum(["pending", "approved", "archived"]).optional(),
    limit: z.coerce.number().int().min(1).max(1000).optional(),
  })
  .superRefine((value, ctx) => {
    const hasProduct = typeof value.productId === "string";
    const hasBuildSheet = typeof value.buildSheetId === "string";
    if (!hasProduct && !hasBuildSheet) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide productId or buildSheetId",
      });
    }
  });

export const getExecutionAdrParams = z.object({
  id: z.string().uuid(),
});

export const requestExecutionAdrInput = z.object({
  buildSheetId: z.string().uuid(),
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  question: z.string().min(1).max(20_000),
  contextMarkdown: z.string().min(1).max(50_000).optional(),
  tags: z.array(z.string().min(1)).default([]),
  createdBy: z.string().min(1).max(200).optional(),
});

export const appendExecutionAdrOptionInput = z.object({
  option: z.object({
    key: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    proposalMarkdown: z.string().min(1).max(100_000).default(""),
    sources: z.array(SourceItemSchema).default([]),
    pros: z.array(NoteItemSchema).default([]),
    cons: z.array(NoteItemSchema).default([]),
    risks: z.array(NoteItemSchema).default([]),
    recommended: z.boolean().default(false),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

export const approveExecutionAdrInput = z.object({
  approvedOptionId: z.string().uuid(),
  approvedBy: z.string().min(1).max(200).optional(),
  decisionMarkdown: z.string().min(1).max(100_000).optional(),
});

export const reconcileExecutionAdrInput = z.object({
  reconciledBy: z.string().min(1).max(200).optional(),
  reconciledRef: z.string().min(1).max(2000).optional(),
});

export const archiveExecutionAdrInput = z.object({});

// Product ADRs (from decisions service)
export const listAdrsQuery = z.object({
  productId: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getAdrParams = z.object({
  id: z.string().uuid(),
});

export const requestAdrInput = z.object({
  productId: z.string().uuid(),
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  question: z.string().min(1).max(20_000),
  contextMarkdown: z.string().min(1).max(50_000).optional(),
  status: z.enum(decisionStatusValues).default("draft"),
  initiativeId: z.string().uuid().optional(),
  sliceId: z.string().uuid().optional(),
  tags: z.array(z.string().min(1)).default([]),
});

export const appendResolutionInput = z.object({
  resolution: z.object({
    key: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    proposalMarkdown: z.string().min(1).max(100_000).default(""),
    pros: z.array(NoteItemSchema).default([]),
    cons: z.array(NoteItemSchema).default([]),
    risks: z.array(NoteItemSchema).default([]),
    recommended: z.boolean().default(false),
    sortOrder: z.number().int().min(0).optional(),
  }),
});

export const approveAdrInput = z.object({
  approvedResolutionId: z.string().uuid(),
  approvedBy: z.string().min(1).max(200).optional(),
});

const decisionRefTarget = z
  .object({
    productBriefId: z.string().uuid().optional(),
    requirementId: z.string().uuid().optional(),
    workflowId: z.string().uuid().optional(),
    sliceId: z.string().uuid().optional(),
    buildSheetId: z.string().uuid().optional(),
  })
  .superRefine((value, ctx) => {
    const targets = [
      value.productBriefId,
      value.requirementId,
      value.workflowId,
      value.sliceId,
      value.buildSheetId,
    ].filter(Boolean);
    if (targets.length !== 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide exactly one target id in each ref",
      });
    }
  });

export const setAdrRefsInput = z.object({
  refs: z.array(decisionRefTarget),
});
