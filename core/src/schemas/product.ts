import { z } from "zod";
import {
  initiativeStatusValues,
  productBriefStatusValues,
  requirementKindValues,
} from "../schema/enums";
import { NoteItemSchema, ScopeItemSchema, SignalSchema, TargetRolesSchema } from "./common";

// Re-export NoteItem type for services
export type { NoteItem } from "./common";

// Create Product
export const CreateProductInputSchema = z.object({
  name: z.string().min(1).max(500),
});
export type CreateProductInput = z.infer<typeof CreateProductInputSchema>;

// Product Brief
export const ProductBriefInputSchema = z.object({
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
export type ProductBriefInput = z.infer<typeof ProductBriefInputSchema>;

// Init Initiative
export const InitInitiativeInputSchema = z.object({
  productId: z.string().uuid(),
  initiative: z.object({
    key: z.string().min(1).max(200),
    name: z.string().min(1).max(500),
    status: z.enum(initiativeStatusValues).default("planned"),
  }),
  brief: ProductBriefInputSchema,
});
export type InitInitiativeInput = z.infer<typeof InitInitiativeInputSchema>;

// Outcome
export const OutcomeInputSchema = z.object({
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  description: z.string().min(1).max(20_000).optional(),
  sortOrder: z.number().int().min(0).default(0),
  successSignals: z.array(SignalSchema).default([]),
  guardrailSignals: z.array(SignalSchema).default([]),
});
export type OutcomeInput = z.infer<typeof OutcomeInputSchema>;

// Set Outcomes
export const SetOutcomesInputSchema = z.object({
  initiativeId: z.string().uuid(),
  outcomes: z.array(OutcomeInputSchema),
});
export type SetOutcomesInput = z.infer<typeof SetOutcomesInputSchema>;

// Create Requirement
export const CreateRequirementInputSchema = z.object({
  productId: z.string().uuid(),
  kind: z.enum(requirementKindValues),
  statement: z.string().min(1).max(20_000),
  proofHook: z.record(z.unknown()).optional(),
  failureModes: z.array(z.unknown()).optional(),
  deprecatedAt: z.coerce.date().optional(),
}).superRefine((value, ctx) => {
  if (value.kind === "NFR" && value.failureModes && value.failureModes.length > 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "NFR cannot have failureModes",
    });
  }
});
export type CreateRequirementInput = z.infer<typeof CreateRequirementInputSchema>;

// Upsert Requirement
export const UpsertRequirementInputSchema = z.object({
  productId: z.string().uuid(),
  requirement: z
    .object({
      key: z.string().min(1).max(200),
      kind: z.enum(requirementKindValues),
      statement: z.string().min(1).max(20_000),
      proofHook: z.record(z.unknown()).default({}),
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
export type UpsertRequirementInput = z.infer<typeof UpsertRequirementInputSchema>;

// Set Initiative Requirement Targets
export const SetInitiativeRequirementTargetsInputSchema = z
  .object({
    initiativeId: z.string().uuid(),
    targets: z.array(
      z
        .object({
          requirementId: z.string().uuid().optional(),
          requirementKey: z.string().min(1).optional(),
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
        }),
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
export type SetInitiativeRequirementTargetsInput = z.infer<typeof SetInitiativeRequirementTargetsInputSchema>;
