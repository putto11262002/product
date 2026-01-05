import { z } from "zod";
import { sliceTaskCategoryValues, sliceTaskStatusValues } from "../../db/schema";
import { NoteItemSchema } from "../../services/schemas";

export const getBuildSheetQuery = z.object({
  sliceId: z.string().uuid(),
});

export const initBuildSheetInput = z.object({
  sliceId: z.string().uuid(),
});

export const setBuildSheetMetaInput = z.object({
  sliceId: z.string().uuid(),
  decisionBullets: z.array(NoteItemSchema).default([]),
  risks: z.array(NoteItemSchema).default([]),
});

const sliceTaskInput = z.object({
  category: z.enum(sliceTaskCategoryValues),
  title: z.string().min(1).max(500),
  status: z.enum(sliceTaskStatusValues).default("todo"),
  sortOrder: z.number().int().min(0).default(0),
});

const sliceStoryInput = z
  .object({
    key: z.string().min(1).max(200).optional(),
    title: z.string().min(1).max(500),
    description: z.string().min(1).max(20_000).optional(),
    acceptanceCriteria: z.unknown().default({}),
    sortOrder: z.number().int().min(0).default(0),
    requirementKeys: z.array(z.string().min(1)).default([]),
    workflowStepIds: z.array(z.string().uuid()).default([]),
    tasks: z.array(sliceTaskInput).default([]),
  })
  .superRefine((value, ctx) => {
    const reqSet = new Set(value.requirementKeys);
    if (reqSet.size !== value.requirementKeys.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate requirementKeys" });
    }
    const stepSet = new Set(value.workflowStepIds);
    if (stepSet.size !== value.workflowStepIds.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate workflowStepIds" });
    }
  });

export const setBuildSheetStoriesInput = z
  .object({
    sliceId: z.string().uuid(),
    stories: z.array(sliceStoryInput),
  })
  .superRefine((value, ctx) => {
    const orderSet = new Set<number>();
    for (const s of value.stories) {
      if (orderSet.has(s.sortOrder)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Duplicate story sortOrder",
        });
        return;
      }
      orderSet.add(s.sortOrder);
    }
  });
