import { z } from "zod";
import { sliceStatusValues } from "../schema/enums";
import { NoteItemSchema } from "./common";

// Re-export NoteItem type for services
export type { NoteItem } from "./common";

// Upsert Slice
export const UpsertSliceInputSchema = z.object({
  initiativeId: z.string().uuid(),
  slice: z.object({
    key: z.string().min(1).max(200),
    status: z.enum(sliceStatusValues).default("planned"),
    maturityTag: z.string().min(1).max(200).optional(),
    demo: z.string().min(1).max(20_000).optional(),
    includedSummary: z.record(z.unknown()).default({}),
    backendScope: z.record(z.unknown()).default({}),
    dataScope: z.record(z.unknown()).default({}),
    integrations: z.record(z.unknown()).default({}),
    observability: z.record(z.unknown()).default({}),
    rollout: z.record(z.unknown()).default({}),
    rollback: z.record(z.unknown()).default({}),
    exclusions: z.array(NoteItemSchema).default([]),
    dod: z.array(NoteItemSchema).default([]),
  }),
});
export type UpsertSliceInput = z.infer<typeof UpsertSliceInputSchema>;

// Set Slice Status
export const SetSliceStatusInputSchema = z.object({
  sliceId: z.string().uuid(),
  status: z.enum(sliceStatusValues),
});
export type SetSliceStatusInput = z.infer<typeof SetSliceStatusInputSchema>;

// Set Slice Inclusions
export const SetSliceInclusionsInputSchema = z
  .object({
    sliceId: z.string().uuid(),
    requirementKeys: z.array(z.string().min(1)).default([]),
    workflowStepIds: z.array(z.string().uuid()).default([]),
  })
  .superRefine((value, ctx) => {
    const reqSet = new Set(value.requirementKeys);
    if (reqSet.size !== value.requirementKeys.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duplicate requirementKeys",
      });
    }
    const stepSet = new Set(value.workflowStepIds);
    if (stepSet.size !== value.workflowStepIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Duplicate workflowStepIds",
      });
    }
  });
export type SetSliceInclusionsInput = z.infer<typeof SetSliceInclusionsInputSchema>;
