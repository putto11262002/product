import { z } from "zod";
import { releaseOpsEntryKindValues } from "../../db/schema";

export const listOpsNotesQuery = z.object({
  initiativeId: z.string().uuid(),
  kind: z.enum(releaseOpsEntryKindValues).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export const initOpsNotesInput = z.object({
  initiativeId: z.string().uuid(),
});

export const getOpsNotesParams = z.object({
  id: z.string().uuid(),
});

export const appendOpsNoteEntryInput = z.object({
  entry: z.object({
    kind: z.enum(releaseOpsEntryKindValues).default("note"),
    title: z.string().min(1).max(500),
    bodyMarkdown: z.string().max(200_000).default(""),
    data: z.unknown().default({}),
    createdBy: z.string().min(1).max(200).optional(),
  }),
});
