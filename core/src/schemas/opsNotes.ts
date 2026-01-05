import { z } from "zod";
import { releaseOpsEntryKindValues } from "../schema/enums";

// Init Ops Notes
export const InitOpsNotesInputSchema = z.object({
  initiativeId: z.string().uuid(),
});
export type InitOpsNotesInput = z.infer<typeof InitOpsNotesInputSchema>;

// Append Ops Note Entry
export const AppendOpsNoteEntryInputSchema = z.object({
  initiativeId: z.string().uuid(),
  entry: z.object({
    kind: z.enum(releaseOpsEntryKindValues).default("note"),
    title: z.string().min(1).max(500),
    bodyMarkdown: z.string().max(200_000).default(""),
    data: z.record(z.unknown()).default({}),
    createdBy: z.string().min(1).max(200).optional(),
  }),
});
export type AppendOpsNoteEntryInput = z.infer<typeof AppendOpsNoteEntryInputSchema>;
