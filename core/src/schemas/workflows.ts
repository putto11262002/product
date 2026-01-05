import { z } from "zod";
import { workflowStatusValues, workflowFailureTypeValues } from "../schema/enums";
import { NoteItemSchema } from "./common";

// Re-export NoteItem type for services
export type { NoteItem } from "./common";

// Upsert Workflow
export const UpsertWorkflowInputSchema = z.object({
  initiativeId: z.string().uuid(),
  workflow: z.object({
    key: z.string().min(1).max(200),
    name: z.string().min(1).max(500),
    primaryRole: z.string().min(1).max(500).optional(),
    goal: z.string().min(1).max(20_000).optional(),
    tier: z.string().min(1).max(200).optional(),
    maturityTarget: z.string().min(1).max(200).optional(),
    owner: z.string().min(1).max(200).optional(),
    status: z.enum(workflowStatusValues).default("stub"),
    notes: z.array(NoteItemSchema).default([]),
    linkedFrNfr: z.array(z.string().min(1)).default([]),
  }),
});
export type UpsertWorkflowInput = z.infer<typeof UpsertWorkflowInputSchema>;

// Workflow Step Failure
export const WorkflowStepFailureInputSchema = z.object({
  type: z.enum(workflowFailureTypeValues),
  behavior: z.string().min(1).max(20_000),
  sortOrder: z.number().int().min(0).default(0),
});
export type WorkflowStepFailureInput = z.infer<typeof WorkflowStepFailureInputSchema>;

// Workflow Step
export const WorkflowStepInputSchema = z.object({
  stepNumber: z.number().int().min(1),
  title: z.string().min(1).max(500),
  description: z.string().min(1).max(20_000).optional(),
  proofNotes: z.array(NoteItemSchema).default([]),
  requirementKeys: z.array(z.string().min(1)).default([]),
  failures: z.array(WorkflowStepFailureInputSchema).default([]),
});
export type WorkflowStepInput = z.infer<typeof WorkflowStepInputSchema>;

// Publish Workflow Card
export const PublishWorkflowCardInputSchema = z.object({
  workflowId: z.string().uuid(),
  card: z.object({
    summary: z.string().min(1).max(20_000).optional(),
    proofNotes: z.array(NoteItemSchema).default([]),
    workflowRequirementKeys: z.array(z.string().min(1)).default([]),
    steps: z.array(WorkflowStepInputSchema),
  }),
});
export type PublishWorkflowCardInput = z.infer<typeof PublishWorkflowCardInputSchema>;

// Set Workflow Status
export const SetWorkflowStatusInputSchema = z.object({
  workflowId: z.string().uuid(),
  status: z.enum(workflowStatusValues),
});
export type SetWorkflowStatusInput = z.infer<typeof SetWorkflowStatusInputSchema>;
