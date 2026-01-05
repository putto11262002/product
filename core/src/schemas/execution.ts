import { z } from "zod";
import { executionRunStatusValues } from "../schema/enums";
import { NoteItemSchema, SourceItemSchema } from "./common";

// Re-export NoteItem and SourceItem types for services
export type { NoteItem, SourceItem } from "./common";

// Draft Execution Plan
export const DraftExecutionPlanInputSchema = z.object({
  sliceId: z.string().uuid(),
  title: z.string().min(1).max(500),
  planMarkdown: z.string().min(1).max(200_000),
  supersedesExecutionPlanId: z.string().uuid().optional(),
  createdBy: z.string().min(1).max(200).optional(),
});
export type DraftExecutionPlanInput = z.infer<typeof DraftExecutionPlanInputSchema>;

// Approve Execution Plan
export const ApproveExecutionPlanInputSchema = z.object({
  executionPlanId: z.string().uuid(),
  approvedBy: z.string().min(1).max(200).optional(),
});
export type ApproveExecutionPlanInput = z.infer<typeof ApproveExecutionPlanInputSchema>;

// Cancel Execution Plan
export const CancelExecutionPlanInputSchema = z.object({
  executionPlanId: z.string().uuid(),
});
export type CancelExecutionPlanInput = z.infer<typeof CancelExecutionPlanInputSchema>;

// Request Execution ADR
export const RequestExecutionAdrInputSchema = z.object({
  buildSheetId: z.string().uuid(),
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  question: z.string().min(1).max(20_000),
  contextMarkdown: z.string().min(1).max(50_000).optional(),
  tags: z.array(z.string().min(1)).default([]),
  createdBy: z.string().min(1).max(200).optional(),
});
export type RequestExecutionAdrInput = z.infer<typeof RequestExecutionAdrInputSchema>;

// Add Execution ADR Option
export const AddExecutionAdrOptionInputSchema = z.object({
  executionAdrId: z.string().uuid(),
  option: z.object({
    key: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    proposalMarkdown: z.string().max(100_000).default(""),
    sources: z.array(SourceItemSchema).default([]),
    pros: z.array(NoteItemSchema).default([]),
    cons: z.array(NoteItemSchema).default([]),
    risks: z.array(NoteItemSchema).default([]),
    recommended: z.boolean().default(false),
    sortOrder: z.number().int().min(0).optional(),
  }),
});
export type AddExecutionAdrOptionInput = z.infer<typeof AddExecutionAdrOptionInputSchema>;

// Approve Execution ADR
export const ApproveExecutionAdrInputSchema = z.object({
  executionAdrId: z.string().uuid(),
  approvedOptionId: z.string().uuid(),
  approvedBy: z.string().min(1).max(200).optional(),
  decisionMarkdown: z.string().min(1).max(100_000).optional(),
});
export type ApproveExecutionAdrInput = z.infer<typeof ApproveExecutionAdrInputSchema>;

// Reconcile Execution ADR
export const ReconcileExecutionAdrInputSchema = z.object({
  executionAdrId: z.string().uuid(),
  reconciledBy: z.string().min(1).max(200).optional(),
  reconciledRef: z.string().min(1).max(2000).optional(),
});
export type ReconcileExecutionAdrInput = z.infer<typeof ReconcileExecutionAdrInputSchema>;

// Start Execution Run
export const StartExecutionRunInputSchema = z.object({
  executionPlanId: z.string().uuid(),
  repoRef: z.string().min(1).max(2000).optional(),
  baseBranch: z.string().min(1).max(500).optional(),
  branchName: z.string().min(1).max(500).optional(),
  worktreePath: z.string().min(1).max(5000).optional(),
  prUrl: z.string().min(1).max(5000).optional(),
  startedBy: z.string().min(1).max(200).optional(),
});
export type StartExecutionRunInput = z.infer<typeof StartExecutionRunInputSchema>;

// Append Run Event
export const AppendRunEventInputSchema = z.object({
  executionRunId: z.string().uuid(),
  type: z.string().min(1).max(200).default("note"),
  bodyMarkdown: z.string().min(1).max(200_000),
  actor: z.string().min(1).max(200).optional(),
});
export type AppendRunEventInput = z.infer<typeof AppendRunEventInputSchema>;

// End Execution Run
export const EndExecutionRunInputSchema = z.object({
  executionRunId: z.string().uuid(),
  status: z.enum(executionRunStatusValues),
  actor: z.string().min(1).max(200).optional(),
});
export type EndExecutionRunInput = z.infer<typeof EndExecutionRunInputSchema>;
