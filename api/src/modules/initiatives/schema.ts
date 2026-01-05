import { z } from "zod";
import {
  initiativeStatusValues,
  productBriefStatusValues,
  initiativeRequirementDispositionValues,
} from "../../db/schema";
import { TargetRolesSchema, ScopeItemSchema, NoteItemSchema, SignalSchema } from "../../services/schemas";

export const listInitiativesQuery = z.object({
  productId: z.string().uuid(),
  limit: z.coerce.number().int().min(1).max(1000).optional(),
});

export const getInitiativeParams = z.object({
  id: z.string().uuid(),
});

const productBriefInput = z.object({
  status: z.enum(productBriefStatusValues).default("draft"),
  problemStatement: z.string().min(1).max(20_000).optional(),
  targetRoles: TargetRolesSchema.default([]),
  scopeIn: z.array(ScopeItemSchema).default([]),
  scopeOut: z.array(ScopeItemSchema).default([]),
  constraints: z.array(NoteItemSchema).default([]),
  assumptions: z.array(NoteItemSchema).default([]),
  dependencies: z.array(NoteItemSchema).default([]),
  risks: z.array(NoteItemSchema).default([]),
  blockers: z.array(NoteItemSchema).default([]),
});

export const initInitiativeInput = z.object({
  productId: z.string().uuid(),
  initiative: z.object({
    key: z.string().min(1).max(200),
    name: z.string().min(1).max(500),
    status: z.enum(initiativeStatusValues).default("planned"),
  }),
  brief: productBriefInput,
});

export const setOutcomesInput = z.object({
  initiativeId: z.string().uuid(),
  outcomes: z.array(
    z.object({
      key: z.string().min(1).max(200),
      title: z.string().min(1).max(500),
      description: z.string().min(1).max(20_000).optional(),
      sortOrder: z.number().int().min(0).default(0),
      successSignals: z.array(SignalSchema).default([]),
      guardrailSignals: z.array(SignalSchema).default([]),
    })
  ),
});

export const setInitiativeRequirementTargetsInput = z
  .object({
    initiativeId: z.string().uuid(),
    targets: z.array(
      z
        .object({
          requirementId: z.string().uuid().optional(),
          requirementKey: z.string().min(1).optional(),
          disposition: z.enum(initiativeRequirementDispositionValues).default("included"),
          notes: z.string().min(1).max(4000).optional(),
        })
        .superRefine((value, ctx) => {
          const hasId = typeof value.requirementId === "string";
          const hasKey = typeof value.requirementKey === "string";
          if (hasId === hasKey) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Provide exactly one of requirementId or requirementKey",
            });
          }
        })
    ),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>();
    for (const target of value.targets) {
      const key = target.requirementId ?? `key:${target.requirementKey}`;
      if (seen.has(key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate target: ${key}`,
        });
        return;
      }
      seen.add(key);
    }
  });
