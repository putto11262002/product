import { z } from "zod";
import { sliceStatusValues } from "../../db/schema";
import { NoteItemSchema } from "../../services/schemas";

export const listSlicesQuery = z.object({
  initiativeId: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getSliceParams = z.object({
  id: z.string().uuid(),
});

export const upsertSliceInput = z.object({
  initiativeId: z.string().uuid(),
  slice: z.object({
    key: z.string().min(1).max(200),
    status: z.enum(sliceStatusValues).default("planned"),
    maturityTag: z.string().min(1).max(200).optional(),
    demo: z.string().min(1).max(20_000).optional(),
    includedSummary: z.unknown().default({}),
    backendScope: z.unknown().default({}),
    dataScope: z.unknown().default({}),
    integrations: z.unknown().default({}),
    observability: z.unknown().default({}),
    rollout: z.unknown().default({}),
    rollback: z.unknown().default({}),
    exclusions: z.array(NoteItemSchema).default([]),
    dod: z.array(NoteItemSchema).default([]),
  }),
});

export const setSliceStatusInput = z.object({
  status: z.enum(sliceStatusValues),
});

export const setSliceInclusionsInput = z
  .object({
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
