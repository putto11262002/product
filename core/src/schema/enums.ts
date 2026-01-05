// Enums for SQLite schema
// Use const arrays + types pattern to avoid SQLite enum syntax

export const initiativeStatusValues = ["planned", "active", "shipped", "archived"] as const;
export type InitiativeStatus = typeof initiativeStatusValues[number];

export const productBriefStatusValues = ["draft", "active", "locked", "deprecated"] as const;
export type ProductBriefStatus = typeof productBriefStatusValues[number];

export const requirementKindValues = ["FR", "NFR"] as const;
export type RequirementKind = typeof requirementKindValues[number];

export const workflowStatusValues = ["stub", "active", "shipped", "deprecated"] as const;
export type WorkflowStatus = typeof workflowStatusValues[number];

export const workflowFailureTypeValues = [
  "permission_denied",
  "validation_failed",
  "conflict",
  "unavailable",
  "partial_completion",
  "other",
] as const;
export type WorkflowFailureType = typeof workflowFailureTypeValues[number];

export const sliceStatusValues = ["planned", "active", "shipped", "deprecated"] as const;
export type SliceStatus = typeof sliceStatusValues[number];

export const sliceTaskCategoryValues = [
  "ux",
  "contract",
  "data",
  "backend",
  "frontend",
  "tests",
  "telemetry",
  "rollout",
] as const;
export type SliceTaskCategory = typeof sliceTaskCategoryValues[number];

export const sliceTaskStatusValues = ["todo", "in_progress", "done", "cancelled"] as const;
export type SliceTaskStatus = typeof sliceTaskStatusValues[number];

export const executionPlanStatusValues = ["draft", "approved", "superseded", "canceled"] as const;
export type ExecutionPlanStatus = typeof executionPlanStatusValues[number];

export const executionAdrStatusValues = ["pending", "approved", "archived"] as const;
export type ExecutionAdrStatus = typeof executionAdrStatusValues[number];

export const executionRunStatusValues = ["active", "merged", "closed", "canceled"] as const;
export type ExecutionRunStatus = typeof executionRunStatusValues[number];

export const decisionStatusValues = [
  "draft",
  "researching",
  "resolutions_ready",
  "accepted",
  "rejected",
  "proposed",
  "superseded",
  "deprecated",
] as const;
export type DecisionStatus = typeof decisionStatusValues[number];

export const decisionEventTypeValues = [
  "request",
  "research",
  "resolutions_generated",
  "review_comment",
  "accepted",
  "rejected",
  "note",
] as const;
export type DecisionEventType = typeof decisionEventTypeValues[number];

export const releaseOpsEntryKindValues = [
  "flag_ramp",
  "rollback",
  "dashboards_alerts",
  "failure_modes",
  "ownership_escalation",
  "runbook",
  "note",
] as const;
export type ReleaseOpsEntryKind = typeof releaseOpsEntryKindValues[number];
