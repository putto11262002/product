import { z } from "zod";
import { decisionStatusValues } from "../schema/enums";
import { NoteItemSchema } from "./common";

// Re-export NoteItem type for services
export type { NoteItem } from "./common";

// Request ADR
export const RequestAdrInputSchema = z.object({
  productId: z.string().uuid(),
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  question: z.string().min(1).max(20_000),
  contextMarkdown: z.string().min(1).max(50_000).optional(),
  status: z.enum(decisionStatusValues).default("draft"),
  tags: z.array(z.string().min(1)).default([]),
  initiativeId: z.string().uuid().optional(),
  sliceId: z.string().uuid().optional(),
});
export type RequestAdrInput = z.infer<typeof RequestAdrInputSchema>;

// Append Resolution
export const AppendResolutionInputSchema = z.object({
  decisionId: z.string().uuid(),
  key: z.string().min(1).max(200),
  title: z.string().min(1).max(500),
  proposalMarkdown: z.string().max(100_000).default(""),
  pros: z.array(NoteItemSchema).default([]),
  cons: z.array(NoteItemSchema).default([]),
  risks: z.array(NoteItemSchema).default([]),
  recommended: z.boolean().default(false),
  sortOrder: z.number().int().min(0).optional(),
});
export type AppendResolutionInput = z.infer<typeof AppendResolutionInputSchema>;

// Approve ADR
export const ApproveAdrInputSchema = z.object({
  decisionId: z.string().uuid(),
  approvedResolutionId: z.string().uuid(),
  approvedBy: z.string().min(1).max(200).optional(),
});
export type ApproveAdrInput = z.infer<typeof ApproveAdrInputSchema>;

// Set ADR Refs
export const SetAdrRefsInputSchema = z.object({
  decisionId: z.string().uuid(),
  refs: z
    .array(
      z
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
          ].filter((v) => typeof v === "string");
          if (targets.length !== 1) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Provide exactly one target per ref",
            });
          }
        })
    )
    .default([]),
});
export type SetAdrRefsInput = z.infer<typeof SetAdrRefsInputSchema>;
