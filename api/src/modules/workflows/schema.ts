import { z } from "zod";
import { workflowStatusValues, workflowFailureTypeValues } from "../../db/schema";
import { NoteItemSchema } from "../../services/schemas";

export const listWorkflowsQuery = z.object({
  initiativeId: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getWorkflowParams = z.object({
  id: z.string().uuid(),
});

export const upsertWorkflowInput = z.object({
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

export const setWorkflowStatusInput = z.object({
  status: z.enum(workflowStatusValues),
});

export const publishWorkflowCardInput = z.object({
  card: z.object({
    summary: z.string().min(1).max(20_000).optional(),
    proofNotes: z.array(NoteItemSchema).default([]),
    workflowRequirementKeys: z.array(z.string().min(1)).default([]),
    steps: z.array(
      z.object({
        stepNumber: z.number().int().min(1),
        title: z.string().min(1).max(500),
        description: z.string().min(1).max(20_000).optional(),
        proofNotes: z.array(NoteItemSchema).default([]),
        requirementKeys: z.array(z.string().min(1)).default([]),
        failures: z
          .array(
            z.object({
              type: z.enum(workflowFailureTypeValues),
              behavior: z.string().min(1).max(20_000),
              sortOrder: z.number().int().min(0).default(0),
            })
          )
          .default([]),
      })
    ),
  }),
});
