import { z } from "zod";
import { requirementKindValues } from "../../db/schema";

export const listRequirementsQuery = z.object({
  productId: z.string().uuid(),
  kind: z.enum(requirementKindValues).optional(),
  includeDeprecated: z.coerce.boolean().default(true),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getRequirementParams = z.object({
  id: z.string().uuid(),
});

export const upsertRequirementInput = z.object({
  productId: z.string().uuid(),
  requirement: z
    .object({
      key: z.string().min(1).max(200),
      kind: z.enum(requirementKindValues),
      statement: z.string().min(1).max(20_000),
      proofHook: z.unknown().default({}),
      failureModes: z.array(z.unknown()).default([]),
      deprecatedAt: z.coerce.date().optional(),
    })
    .superRefine((value, ctx) => {
      if (value.kind === "NFR" && value.failureModes.length > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "NFR cannot have failureModes",
        });
      }
    }),
});
