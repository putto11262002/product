import { z } from "zod";
import {
  requirementKindValues,
  executionRunStatusValues,
  executionAdrStatusValues,
} from "../schema/enums";

// Shared limit schema
export const LimitSchema = z.number().int().min(1).max(1000).default(100);

// List Products
export const ListProductsInputSchema = z.object({
  limit: LimitSchema.optional(),
});
export type ListProductsInput = z.infer<typeof ListProductsInputSchema>;

// List Initiatives
export const ListInitiativesInputSchema = z.object({
  productId: z.string().uuid(),
  limit: LimitSchema.optional(),
});
export type ListInitiativesInput = z.infer<typeof ListInitiativesInputSchema>;

// Get Initiative Layer 1
export const GetInitiativeLayer1InputSchema = z.object({
  initiativeId: z.string().uuid(),
});
export type GetInitiativeLayer1Input = z.infer<typeof GetInitiativeLayer1InputSchema>;

// Targeted Requirement (Layer 1 output)
export const TargetedRequirementSchema = z.object({
  key: z.string(),
  kind: z.string(),
  statement: z.string(),
  disposition: z.string(),
  notes: z.string().nullable(),
});
export type TargetedRequirement = z.infer<typeof TargetedRequirementSchema>;

// Layer 1 Bundle (output type)
export const InitiativeLayer1BundleSchema = z.object({
  initiative: z.object({
    id: z.string().uuid(),
    key: z.string(),
    name: z.string(),
    status: z.string(),
    productId: z.string().uuid(),
  }),
  brief: z.object({
    id: z.string().uuid(),
    initiativeId: z.string().uuid(),
    status: z.string(),
    problemStatement: z.string().nullable(),
    targetRoles: z.any(),
    scopeIn: z.any(),
    scopeOut: z.any(),
    constraints: z.any(),
    assumptions: z.any(),
    dependencies: z.any(),
    risks: z.any(),
    blockers: z.any(),
    createdAt: z.date(),
    updatedAt: z.date(),
  }).nullable(),
  outcomes: z.array(z.object({
    id: z.string().uuid(),
    productBriefId: z.string().uuid(),
    key: z.string(),
    title: z.string(),
    description: z.string().nullable(),
    sortOrder: z.number(),
    successSignals: z.any(),
    guardrailSignals: z.any(),
    createdAt: z.date(),
    updatedAt: z.date(),
  })),
  targetedRequirements: z.array(TargetedRequirementSchema),
});
export type InitiativeLayer1Bundle = z.infer<typeof InitiativeLayer1BundleSchema>;

// List Requirements
export const ListRequirementsInputSchema = z.object({
  productId: z.string().uuid(),
  kind: z.enum(requirementKindValues).optional(),
  includeDeprecated: z.boolean().default(true),
  limit: LimitSchema.optional(),
});
export type ListRequirementsInput = z.infer<typeof ListRequirementsInputSchema>;

// Get Requirement
export const GetRequirementInputSchema = z
  .object({
    requirementId: z.string().uuid().optional(),
    productId: z.string().uuid().optional(),
    key: z.string().min(1).optional(),
  })
  .superRefine((value, ctx) => {
    const byId = typeof value.requirementId === "string";
    const byKey = typeof value.productId === "string" && typeof value.key === "string";
    if (byId === byKey) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Provide either requirementId OR (productId + key)",
      });
    }
  });
export type GetRequirementInput = z.infer<typeof GetRequirementInputSchema>;

// List Workflows
export const ListWorkflowsInputSchema = z.object({
  initiativeId: z.string().uuid(),
  limit: LimitSchema.optional(),
});
export type ListWorkflowsInput = z.infer<typeof ListWorkflowsInputSchema>;

// Get Workflow
export const GetWorkflowInputSchema = z.object({
  workflowId: z.string().uuid(),
});
export type GetWorkflowInput = z.infer<typeof GetWorkflowInputSchema>;

// List Slices
export const ListSlicesInputSchema = z.object({
  initiativeId: z.string().uuid(),
  limit: LimitSchema.optional(),
});
export type ListSlicesInput = z.infer<typeof ListSlicesInputSchema>;

// Get Slice
export const GetSliceInputSchema = z.object({
  sliceId: z.string().uuid(),
});
export type GetSliceInput = z.infer<typeof GetSliceInputSchema>;

// Get Build Sheet
export const GetBuildSheetInputSchema = z.object({
  sliceId: z.string().uuid(),
});
export type GetBuildSheetInput = z.infer<typeof GetBuildSheetInputSchema>;

// List Execution Plans
export const ListExecutionPlansInputSchema = z
  .object({
    sliceId: z.string().uuid().optional(),
    buildSheetId: z.string().uuid().optional(),
    limit: LimitSchema.optional(),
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
export type ListExecutionPlansInput = z.infer<typeof ListExecutionPlansInputSchema>;

// Get Execution Plan
export const GetExecutionPlanInputSchema = z.object({
  executionPlanId: z.string().uuid(),
});
export type GetExecutionPlanInput = z.infer<typeof GetExecutionPlanInputSchema>;

// List Execution ADRs
export const ListExecutionAdrsInputSchema = z
  .object({
    productId: z.string().uuid().optional(),
    buildSheetId: z.string().uuid().optional(),
    status: z.enum(executionAdrStatusValues).optional(),
    limit: LimitSchema.optional(),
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
export type ListExecutionAdrsInput = z.infer<typeof ListExecutionAdrsInputSchema>;

// Get Execution ADR
export const GetExecutionAdrInputSchema = z.object({
  executionAdrId: z.string().uuid(),
});
export type GetExecutionAdrInput = z.infer<typeof GetExecutionAdrInputSchema>;

// List Execution Runs
export const ListExecutionRunsInputSchema = z.object({
  executionPlanId: z.string().uuid().optional(),
  status: z.enum(executionRunStatusValues).optional(),
  limit: LimitSchema.optional(),
});
export type ListExecutionRunsInput = z.infer<typeof ListExecutionRunsInputSchema>;

// Get Execution Run
export const GetExecutionRunInputSchema = z.object({
  executionRunId: z.string().uuid(),
});
export type GetExecutionRunInput = z.infer<typeof GetExecutionRunInputSchema>;

// List ADRs
export const ListAdrsInputSchema = z.object({
  productId: z.string().uuid(),
  limit: LimitSchema.optional(),
});
export type ListAdrsInput = z.infer<typeof ListAdrsInputSchema>;

// Get ADR
export const GetAdrInputSchema = z.object({
  decisionId: z.string().uuid(),
});
export type GetAdrInput = z.infer<typeof GetAdrInputSchema>;

// List Ops Notes
export const ListOpsNotesInputSchema = z.object({
  initiativeId: z.string().uuid(),
});
export type ListOpsNotesInput = z.infer<typeof ListOpsNotesInputSchema>;
