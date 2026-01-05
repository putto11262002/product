import { z } from "zod";
import { sliceTaskCategoryValues, sliceTaskStatusValues } from "../schema/enums";
import { NoteItemSchema } from "./common";

// Re-export NoteItem type for services
export type { NoteItem } from "./common";

// Init Build Sheet
export const InitBuildSheetInputSchema = z.object({
  sliceId: z.string().uuid(),
});
export type InitBuildSheetInput = z.infer<typeof InitBuildSheetInputSchema>;

// Set Build Sheet Meta
export const SetBuildSheetMetaInputSchema = z.object({
  sliceId: z.string().uuid(),
  decisionBullets: z.array(NoteItemSchema).default([]),
  risks: z.array(NoteItemSchema).default([]),
});
export type SetBuildSheetMetaInput = z.infer<typeof SetBuildSheetMetaInputSchema>;

// Slice Task
export const SliceTaskInputSchema = z.object({
  category: z.enum(sliceTaskCategoryValues),
  title: z.string().min(1).max(500),
  status: z.enum(sliceTaskStatusValues).default("todo"),
  sortOrder: z.number().int().min(0).default(0),
});
export type SliceTaskInput = z.infer<typeof SliceTaskInputSchema>;

// Slice Story
export const SliceStoryInputSchema = z
  .object({
    key: z.string().min(1).max(200).optional(),
    title: z.string().min(1).max(500),
    description: z.string().min(1).max(20_000).optional(),
    acceptanceCriteria: z.record(z.unknown()).default({}),
    sortOrder: z.number().int().min(0).default(0),
    requirementKeys: z.array(z.string().min(1)).default([]),
    workflowStepIds: z.array(z.string().uuid()).default([]),
    tasks: z.array(SliceTaskInputSchema).default([]),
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
export type SliceStoryInput = z.infer<typeof SliceStoryInputSchema>;

// Set Build Sheet Stories
export const SetBuildSheetStoriesInputSchema = z
  .object({
    sliceId: z.string().uuid(),
    stories: z.array(SliceStoryInputSchema),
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
export type SetBuildSheetStoriesInput = z.infer<typeof SetBuildSheetStoriesInputSchema>;
