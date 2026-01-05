import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import type {
  InitiativeStatus,
  ProductBriefStatus,
  RequirementKind,
  WorkflowStatus,
  WorkflowFailureType,
  SliceStatus,
  SliceTaskCategory,
  SliceTaskStatus,
  ExecutionPlanStatus,
  ExecutionAdrStatus,
  ExecutionRunStatus,
  DecisionStatus,
  DecisionEventType,
  ReleaseOpsEntryKind,
} from "./enums";
import type {
  TargetRoles,
  ScopeItem,
  NoteItem,
  Signal,
  SourceItem,
} from "./types";

// Products
export const products = sqliteTable(
  "product_products",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [uniqueIndex("products_slug_uq").on(t.slug)],
);

// Initiatives
export const initiatives = sqliteTable(
  "product_initiatives",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    status: text("status").$type<InitiativeStatus>().notNull().default("planned"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("initiatives_product_key_uq").on(t.productId, t.key),
    index("initiatives_product_idx").on(t.productId),
  ],
);

// Product Briefs
export const productBriefs = sqliteTable(
  "product_product_briefs",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    initiativeId: text("initiative_id").notNull().references(() => initiatives.id, { onDelete: "cascade" }),
    status: text("status").$type<ProductBriefStatus>().notNull().default("draft"),
    problemStatement: text("problem_statement"),
    targetRoles: text("target_roles", { mode: "json" }).$type<TargetRoles>().notNull().default([]),
    scopeIn: text("scope_in", { mode: "json" }).$type<ScopeItem[]>().notNull().default([]),
    scopeOut: text("scope_out", { mode: "json" }).$type<ScopeItem[]>().notNull().default([]),
    constraints: text("constraints", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    assumptions: text("assumptions", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    dependencies: text("dependencies", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    risks: text("risks", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    blockers: text("blockers", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("product_briefs_initiative_uq").on(t.initiativeId),
    index("product_briefs_initiative_idx").on(t.initiativeId),
  ],
);

// Outcomes
export const outcomes = sqliteTable(
  "product_outcomes",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productBriefId: text("product_brief_id").notNull().references(() => productBriefs.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
    successSignals: text("success_signals", { mode: "json" }).$type<Signal[]>().notNull().default([]),
    guardrailSignals: text("guardrail_signals", { mode: "json" }).$type<Signal[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("outcomes_brief_key_uq").on(t.productBriefId, t.key),
    index("outcomes_brief_sort_idx").on(t.productBriefId, t.sortOrder),
  ],
);

// Requirements
export const requirements = sqliteTable(
  "product_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    kind: text("kind").$type<RequirementKind>().notNull(),
    statement: text("statement").notNull(),
    proofHook: text("proof_hook", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    failureModes: text("failure_modes", { mode: "json" }).$type<unknown[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
    deprecatedAt: text("deprecated_at"),
  },
  (t) => [
    uniqueIndex("requirements_product_key_uq").on(t.productId, t.key),
    index("requirements_product_kind_idx").on(t.productId, t.kind),
  ],
);

// Initiative Requirements (targeting)
export const initiativeRequirements = sqliteTable(
  "product_initiative_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    initiativeId: text("initiative_id").notNull().references(() => initiatives.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    notes: text("notes"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("initiative_requirements_uq").on(t.initiativeId, t.requirementId),
    index("initiative_requirements_initiative_idx").on(t.initiativeId),
    index("initiative_requirements_requirement_idx").on(t.requirementId),
  ],
);

// Initiative Workflows (W-*)
export const initiativeWorkflows = sqliteTable(
  "product_initiative_workflows",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    initiativeId: text("initiative_id").notNull().references(() => initiatives.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    name: text("name").notNull(),
    primaryRole: text("primary_role"),
    goal: text("goal"),
    tier: text("tier"),
    maturityTarget: text("maturity_target"),
    owner: text("owner"),
    status: text("status").$type<WorkflowStatus>().notNull().default("stub"),
    linkedFrNfr: text("linked_fr_nfr", { mode: "json" }).$type<string[]>().notNull().default([]),
    notes: text("notes", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("initiative_workflows_initiative_key_uq").on(t.initiativeId, t.key),
    index("initiative_workflows_initiative_idx").on(t.initiativeId),
    index("initiative_workflows_status_idx").on(t.initiativeId, t.status),
  ],
);

// Workflow Cards (W*)
export const workflowCards = sqliteTable(
  "product_workflow_cards",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    workflowId: text("workflow_id").notNull().references(() => initiativeWorkflows.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
    summary: text("summary"),
    proofNotes: text("proof_notes", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("workflow_cards_workflow_version_uq").on(t.workflowId, t.version),
    index("workflow_cards_workflow_active_idx").on(t.workflowId, t.isActive),
  ],
);

// Workflow Steps
export const workflowSteps = sqliteTable(
  "product_workflow_steps",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    workflowCardId: text("workflow_card_id").notNull().references(() => workflowCards.id, { onDelete: "cascade" }),
    stepNumber: integer("step_number").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    proofNotes: text("proof_notes", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("workflow_steps_card_step_uq").on(t.workflowCardId, t.stepNumber),
    index("workflow_steps_card_idx").on(t.workflowCardId),
  ],
);

// Workflow Step Failures
export const workflowStepFailures = sqliteTable(
  "product_workflow_step_failures",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    workflowStepId: text("workflow_step_id").notNull().references(() => workflowSteps.id, { onDelete: "cascade" }),
    type: text("type").$type<WorkflowFailureType>().notNull(),
    behavior: text("behavior").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("workflow_step_failures_step_idx").on(t.workflowStepId),
    index("workflow_step_failures_step_type_idx").on(t.workflowStepId, t.type),
  ],
);

// Workflow Requirements (workflow-level)
export const workflowRequirements = sqliteTable(
  "product_workflow_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    workflowId: text("workflow_id").notNull().references(() => initiativeWorkflows.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("workflow_requirements_uq").on(t.workflowId, t.requirementId),
    index("workflow_requirements_workflow_idx").on(t.workflowId),
    index("workflow_requirements_requirement_idx").on(t.requirementId),
  ],
);

// Workflow Step Requirements (step-level)
export const workflowStepRequirements = sqliteTable(
  "product_workflow_step_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    workflowStepId: text("workflow_step_id").notNull().references(() => workflowSteps.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("workflow_step_requirements_uq").on(t.workflowStepId, t.requirementId),
    index("workflow_step_requirements_step_idx").on(t.workflowStepId),
    index("workflow_step_requirements_requirement_idx").on(t.requirementId),
  ],
);

// Slices (S-*)
export const slices = sqliteTable(
  "product_slices",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    initiativeId: text("initiative_id").notNull().references(() => initiatives.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    status: text("status").$type<SliceStatus>().notNull().default("planned"),
    maturityTag: text("maturity_tag"),
    demo: text("demo"),
    includedSummary: text("included_summary", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    backendScope: text("backend_scope", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    dataScope: text("data_scope", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    integrations: text("integrations", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    observability: text("observability", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    rollout: text("rollout", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    rollback: text("rollback", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    exclusions: text("exclusions", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    dod: text("dod", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slices_initiative_key_uq").on(t.initiativeId, t.key),
    index("slices_initiative_idx").on(t.initiativeId),
    index("slices_status_idx").on(t.initiativeId, t.status),
  ],
);

// Slice Requirements
export const sliceRequirements = sqliteTable(
  "product_slice_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    sliceId: text("slice_id").notNull().references(() => slices.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slice_requirements_uq").on(t.sliceId, t.requirementId),
    index("slice_requirements_slice_idx").on(t.sliceId),
    index("slice_requirements_requirement_idx").on(t.requirementId),
  ],
);

// Slice Workflow Steps
export const sliceWorkflowSteps = sqliteTable(
  "product_slice_workflow_steps",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    sliceId: text("slice_id").notNull().references(() => slices.id, { onDelete: "cascade" }),
    workflowStepId: text("workflow_step_id").notNull().references(() => workflowSteps.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slice_workflow_steps_uq").on(t.sliceId, t.workflowStepId),
    index("slice_workflow_steps_slice_idx").on(t.sliceId),
    index("slice_workflow_steps_step_idx").on(t.workflowStepId),
  ],
);

// Slice Build Sheets
export const sliceBuildSheets = sqliteTable(
  "product_slice_build_sheets",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    sliceId: text("slice_id").notNull().references(() => slices.id, { onDelete: "cascade" }),
    decisionBullets: text("decision_bullets", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    risks: text("risks", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slice_build_sheets_slice_uq").on(t.sliceId),
    index("slice_build_sheets_slice_idx").on(t.sliceId),
  ],
);

// Slice Stories
export const sliceStories = sqliteTable(
  "product_slice_stories",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    buildSheetId: text("build_sheet_id").notNull().references(() => sliceBuildSheets.id, { onDelete: "cascade" }),
    key: text("key"),
    title: text("title").notNull(),
    description: text("description"),
    acceptanceCriteria: text("acceptance_criteria", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("slice_stories_build_sheet_idx").on(t.buildSheetId),
    uniqueIndex("slice_stories_build_sheet_sort_uq").on(t.buildSheetId, t.sortOrder),
  ],
);

// Slice Story Requirements
export const sliceStoryRequirements = sqliteTable(
  "product_slice_story_requirements",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    storyId: text("story_id").notNull().references(() => sliceStories.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").notNull().references(() => requirements.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slice_story_requirements_uq").on(t.storyId, t.requirementId),
    index("slice_story_requirements_story_idx").on(t.storyId),
    index("slice_story_requirements_requirement_idx").on(t.requirementId),
  ],
);

// Slice Story Workflow Steps
export const sliceStoryWorkflowSteps = sqliteTable(
  "product_slice_story_workflow_steps",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    storyId: text("story_id").notNull().references(() => sliceStories.id, { onDelete: "cascade" }),
    workflowStepId: text("workflow_step_id").notNull().references(() => workflowSteps.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("slice_story_workflow_steps_uq").on(t.storyId, t.workflowStepId),
    index("slice_story_workflow_steps_story_idx").on(t.storyId),
    index("slice_story_workflow_steps_step_idx").on(t.workflowStepId),
  ],
);

// Slice Tasks
export const sliceTasks = sqliteTable(
  "product_slice_tasks",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    storyId: text("story_id").notNull().references(() => sliceStories.id, { onDelete: "cascade" }),
    category: text("category").$type<SliceTaskCategory>().notNull(),
    title: text("title").notNull(),
    status: text("status").$type<SliceTaskStatus>().notNull().default("todo"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("slice_tasks_story_idx").on(t.storyId),
    index("slice_tasks_story_category_idx").on(t.storyId, t.category),
    uniqueIndex("slice_tasks_story_category_sort_uq").on(t.storyId, t.category, t.sortOrder),
  ],
);

// Execution Plans
export const executionPlans = sqliteTable(
  "product_execution_plans",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    initiativeId: text("initiative_id").references(() => initiatives.id, { onDelete: "set null" }),
    sliceId: text("slice_id").references(() => slices.id, { onDelete: "set null" }),
    buildSheetId: text("build_sheet_id").notNull().references(() => sliceBuildSheets.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    planMarkdown: text("plan_markdown").notNull().default(""),
    status: text("status").$type<ExecutionPlanStatus>().notNull().default("draft"),
    supersedesExecutionPlanId: text("supersedes_execution_plan_id").references((): any => executionPlans.id, { onDelete: "set null" }),
    approvedBy: text("approved_by"),
    approvedAt: text("approved_at"),
    createdBy: text("created_by"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("execution_plans_build_sheet_idx").on(t.buildSheetId),
    index("execution_plans_slice_idx").on(t.sliceId),
    index("execution_plans_product_status_idx").on(t.productId, t.status),
    index("execution_plans_product_build_sheet_idx").on(t.productId, t.buildSheetId),
    index("execution_plans_supersedes_idx").on(t.supersedesExecutionPlanId),
  ],
);

// Execution ADRs
export const executionAdrs = sqliteTable(
  "product_execution_adrs",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    initiativeId: text("initiative_id").references(() => initiatives.id, { onDelete: "set null" }),
    sliceId: text("slice_id").references(() => slices.id, { onDelete: "set null" }),
    buildSheetId: text("build_sheet_id").notNull().references(() => sliceBuildSheets.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    status: text("status").$type<ExecutionAdrStatus>().notNull().default("pending"),
    question: text("question").notNull().default(""),
    contextMarkdown: text("context_markdown"),
    decisionMarkdown: text("decision_markdown"),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    approvedOptionId: text("approved_option_id"),
    approvedBy: text("approved_by"),
    approvedAt: text("approved_at"),
    reconciledAt: text("reconciled_at"),
    reconciledBy: text("reconciled_by"),
    reconciledRef: text("reconciled_ref"),
    createdBy: text("created_by"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("execution_adrs_product_key_uq").on(t.productId, t.key),
    index("execution_adrs_build_sheet_idx").on(t.buildSheetId),
    index("execution_adrs_product_status_idx").on(t.productId, t.status),
    index("execution_adrs_product_build_sheet_status_idx").on(t.productId, t.buildSheetId, t.status),
  ],
);

// Execution ADR Options
export const executionAdrOptions = sqliteTable(
  "product_execution_adr_options",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    executionAdrId: text("execution_adr_id").notNull().references(() => executionAdrs.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    proposalMarkdown: text("proposal_markdown").notNull().default(""),
    sources: text("sources", { mode: "json" }).$type<SourceItem[]>().notNull().default([]),
    pros: text("pros", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    cons: text("cons", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    risks: text("risks", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    recommended: integer("recommended", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("execution_adr_options_adr_key_uq").on(t.executionAdrId, t.key),
    uniqueIndex("execution_adr_options_adr_sort_uq").on(t.executionAdrId, t.sortOrder),
    index("execution_adr_options_adr_idx").on(t.executionAdrId),
  ],
);

// Execution Runs
export const executionRuns = sqliteTable(
  "product_execution_runs",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    executionPlanId: text("execution_plan_id").notNull().references(() => executionPlans.id, { onDelete: "cascade" }),
    attempt: integer("attempt").notNull(),
    status: text("status").$type<ExecutionRunStatus>().notNull().default("active"),
    repoRef: text("repo_ref"),
    baseBranch: text("base_branch"),
    branchName: text("branch_name"),
    worktreePath: text("worktree_path"),
    prUrl: text("pr_url"),
    startedBy: text("started_by"),
    startedAt: text("started_at").$defaultFn(() => new Date().toISOString()).notNull(),
    endedAt: text("ended_at"),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("execution_runs_plan_attempt_uq").on(t.executionPlanId, t.attempt),
    index("execution_runs_plan_status_idx").on(t.executionPlanId, t.status),
    index("execution_runs_status_idx").on(t.status),
  ],
);

// Execution Run Events
export const executionRunEvents = sqliteTable(
  "product_execution_run_events",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    executionRunId: text("execution_run_id").notNull().references(() => executionRuns.id, { onDelete: "cascade" }),
    type: text("type").notNull().default("note"),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    actor: text("actor"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [index("execution_run_events_run_created_idx").on(t.executionRunId, t.createdAt)],
);

// Decisions / ADRs
export const decisions = sqliteTable(
  "product_decisions",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    productId: text("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
    initiativeId: text("initiative_id").references(() => initiatives.id, { onDelete: "set null" }),
    sliceId: text("slice_id").references(() => slices.id, { onDelete: "set null" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    status: text("status").$type<DecisionStatus>().notNull().default("draft"),
    question: text("question").notNull().default(""),
    contextMarkdown: text("context_markdown"),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    decisionMarkdown: text("decision_markdown"),
    tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
    supersededByDecisionId: text("superseded_by_decision_id"),
    approvedResolutionId: text("approved_resolution_id"),
    approvedBy: text("approved_by"),
    approvedAt: text("approved_at"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("decisions_product_key_uq").on(t.productId, t.key),
    index("decisions_product_status_idx").on(t.productId, t.status),
    index("decisions_initiative_idx").on(t.initiativeId),
    index("decisions_slice_idx").on(t.sliceId),
  ],
);

// Decision Resolutions
export const decisionResolutions = sqliteTable(
  "product_decision_resolutions",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    decisionId: text("decision_id").notNull().references(() => decisions.id, { onDelete: "cascade" }),
    key: text("key").notNull(),
    title: text("title").notNull(),
    proposalMarkdown: text("proposal_markdown").notNull().default(""),
    pros: text("pros", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    cons: text("cons", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    risks: text("risks", { mode: "json" }).$type<NoteItem[]>().notNull().default([]),
    recommended: integer("recommended", { mode: "boolean" }).notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("decision_resolutions_decision_key_uq").on(t.decisionId, t.key),
    uniqueIndex("decision_resolutions_decision_sort_uq").on(t.decisionId, t.sortOrder),
    index("decision_resolutions_decision_idx").on(t.decisionId),
  ],
);

// Decision Events
export const decisionEvents = sqliteTable(
  "product_decision_events",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    decisionId: text("decision_id").notNull().references(() => decisions.id, { onDelete: "cascade" }),
    type: text("type").$type<DecisionEventType>().notNull(),
    actor: text("actor").notNull(),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    payload: text("payload", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [index("decision_events_decision_idx").on(t.decisionId)],
);

// Decision Refs
export const decisionRefs = sqliteTable(
  "product_decision_refs",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    decisionId: text("decision_id").notNull().references(() => decisions.id, { onDelete: "cascade" }),
    productBriefId: text("product_brief_id").references(() => productBriefs.id, { onDelete: "cascade" }),
    requirementId: text("requirement_id").references(() => requirements.id, { onDelete: "cascade" }),
    workflowId: text("workflow_id").references(() => initiativeWorkflows.id, { onDelete: "cascade" }),
    sliceId: text("slice_id").references(() => slices.id, { onDelete: "cascade" }),
    buildSheetId: text("build_sheet_id").references(() => sliceBuildSheets.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("decision_refs_decision_idx").on(t.decisionId),
    index("decision_refs_brief_idx").on(t.productBriefId),
    index("decision_refs_requirement_idx").on(t.requirementId),
    index("decision_refs_workflow_idx").on(t.workflowId),
    index("decision_refs_slice_idx").on(t.sliceId),
    index("decision_refs_build_sheet_idx").on(t.buildSheetId),
  ],
);

// Release Ops Notes
export const releaseOpsNotes = sqliteTable(
  "product_release_ops_notes",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    initiativeId: text("initiative_id").notNull().references(() => initiatives.id, { onDelete: "cascade" }),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
    updatedAt: text("updated_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    uniqueIndex("release_ops_notes_initiative_uq").on(t.initiativeId),
    index("release_ops_notes_initiative_idx").on(t.initiativeId),
  ],
);

// Release Ops Note Entries
export const releaseOpsNoteEntries = sqliteTable(
  "product_release_ops_note_entries",
  {
    id: text("id").$defaultFn(() => crypto.randomUUID()).primaryKey(),
    releaseOpsNotesId: text("release_ops_notes_id").notNull().references(() => releaseOpsNotes.id, { onDelete: "cascade" }),
    kind: text("kind").$type<ReleaseOpsEntryKind>().notNull().default("note"),
    title: text("title").notNull(),
    bodyMarkdown: text("body_markdown").notNull().default(""),
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull().default({}),
    createdBy: text("created_by"),
    createdAt: text("created_at").$defaultFn(() => new Date().toISOString()).notNull(),
  },
  (t) => [
    index("release_ops_note_entries_notes_created_idx").on(t.releaseOpsNotesId, t.createdAt),
    index("release_ops_note_entries_notes_kind_created_idx").on(t.releaseOpsNotesId, t.kind, t.createdAt),
  ],
);
