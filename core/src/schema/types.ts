import { z } from "zod";

// JSONB field types (Zod-first)
// These are used in both schema and validation

export const TargetRolesSchema = z.union([
  z.array(z.string().min(1)),
  z.array(z.object({ id: z.string().min(1).optional(), name: z.string().min(1) })),
]);
export type TargetRoles = z.infer<typeof TargetRolesSchema>;

export const ScopeItemSchema = z.union([
  z.string().min(1),
  z.object({ id: z.string().min(1).optional(), text: z.string().min(1) }),
]);
export type ScopeItem = z.infer<typeof ScopeItemSchema>;

export const NoteItemSchema = z.union([
  z.string().min(1),
  z.object({
    id: z.string().min(1).optional(),
    text: z.string().min(1),
    severity: z.enum(["low", "medium", "high"]).optional(),
    kind: z.string().min(1).optional(),
  }),
]);
export type NoteItem = z.infer<typeof NoteItemSchema>;

export const SourceItemSchema = z.union([
  z.string().min(1),
  z.object({
    url: z.string().min(1),
    title: z.string().min(1).optional(),
    note: z.string().min(1).optional(),
    accessedAt: z.string().min(1).optional(),
  }),
]);
export type SourceItem = z.infer<typeof SourceItemSchema>;

export const SignalSchema = z.union([
  z.string().min(1),
  z.object({
    type: z.enum(["metric", "event", "log", "dashboard", "note"]),
    name: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    query: z.string().min(1).optional(),
    link: z.string().min(1).optional(),
  }),
]);
export type Signal = z.infer<typeof SignalSchema>;
