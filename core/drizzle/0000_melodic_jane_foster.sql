CREATE TABLE `product_decision_events` (
	`id` text PRIMARY KEY NOT NULL,
	`decision_id` text NOT NULL,
	`type` text NOT NULL,
	`actor` text NOT NULL,
	`body_markdown` text DEFAULT '' NOT NULL,
	`payload` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`decision_id`) REFERENCES `product_decisions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `decision_events_decision_idx` ON `product_decision_events` (`decision_id`);--> statement-breakpoint
CREATE TABLE `product_decision_refs` (
	`id` text PRIMARY KEY NOT NULL,
	`decision_id` text NOT NULL,
	`product_brief_id` text,
	`requirement_id` text,
	`workflow_id` text,
	`slice_id` text,
	`build_sheet_id` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`decision_id`) REFERENCES `product_decisions`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_brief_id`) REFERENCES `product_product_briefs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workflow_id`) REFERENCES `product_initiative_workflows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`build_sheet_id`) REFERENCES `product_slice_build_sheets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `decision_refs_decision_idx` ON `product_decision_refs` (`decision_id`);--> statement-breakpoint
CREATE INDEX `decision_refs_brief_idx` ON `product_decision_refs` (`product_brief_id`);--> statement-breakpoint
CREATE INDEX `decision_refs_requirement_idx` ON `product_decision_refs` (`requirement_id`);--> statement-breakpoint
CREATE INDEX `decision_refs_workflow_idx` ON `product_decision_refs` (`workflow_id`);--> statement-breakpoint
CREATE INDEX `decision_refs_slice_idx` ON `product_decision_refs` (`slice_id`);--> statement-breakpoint
CREATE INDEX `decision_refs_build_sheet_idx` ON `product_decision_refs` (`build_sheet_id`);--> statement-breakpoint
CREATE TABLE `product_decision_resolutions` (
	`id` text PRIMARY KEY NOT NULL,
	`decision_id` text NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`proposal_markdown` text DEFAULT '' NOT NULL,
	`pros` text DEFAULT '[]' NOT NULL,
	`cons` text DEFAULT '[]' NOT NULL,
	`risks` text DEFAULT '[]' NOT NULL,
	`recommended` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`decision_id`) REFERENCES `product_decisions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `decision_resolutions_decision_key_uq` ON `product_decision_resolutions` (`decision_id`,`key`);--> statement-breakpoint
CREATE UNIQUE INDEX `decision_resolutions_decision_sort_uq` ON `product_decision_resolutions` (`decision_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `decision_resolutions_decision_idx` ON `product_decision_resolutions` (`decision_id`);--> statement-breakpoint
CREATE TABLE `product_decisions` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`initiative_id` text,
	`slice_id` text,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`question` text DEFAULT '' NOT NULL,
	`context_markdown` text,
	`body_markdown` text DEFAULT '' NOT NULL,
	`decision_markdown` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`superseded_by_decision_id` text,
	`approved_resolution_id` text,
	`approved_by` text,
	`approved_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `product_products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `decisions_product_key_uq` ON `product_decisions` (`product_id`,`key`);--> statement-breakpoint
CREATE INDEX `decisions_product_status_idx` ON `product_decisions` (`product_id`,`status`);--> statement-breakpoint
CREATE INDEX `decisions_initiative_idx` ON `product_decisions` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `decisions_slice_idx` ON `product_decisions` (`slice_id`);--> statement-breakpoint
CREATE TABLE `product_execution_adr_options` (
	`id` text PRIMARY KEY NOT NULL,
	`execution_adr_id` text NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`proposal_markdown` text DEFAULT '' NOT NULL,
	`sources` text DEFAULT '[]' NOT NULL,
	`pros` text DEFAULT '[]' NOT NULL,
	`cons` text DEFAULT '[]' NOT NULL,
	`risks` text DEFAULT '[]' NOT NULL,
	`recommended` integer DEFAULT false NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`execution_adr_id`) REFERENCES `product_execution_adrs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `execution_adr_options_adr_key_uq` ON `product_execution_adr_options` (`execution_adr_id`,`key`);--> statement-breakpoint
CREATE UNIQUE INDEX `execution_adr_options_adr_sort_uq` ON `product_execution_adr_options` (`execution_adr_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `execution_adr_options_adr_idx` ON `product_execution_adr_options` (`execution_adr_id`);--> statement-breakpoint
CREATE TABLE `product_execution_adrs` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`initiative_id` text,
	`slice_id` text,
	`build_sheet_id` text NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`question` text DEFAULT '' NOT NULL,
	`context_markdown` text,
	`decision_markdown` text,
	`tags` text DEFAULT '[]' NOT NULL,
	`approved_option_id` text,
	`approved_by` text,
	`approved_at` text,
	`reconciled_at` text,
	`reconciled_by` text,
	`reconciled_ref` text,
	`created_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `product_products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`build_sheet_id`) REFERENCES `product_slice_build_sheets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `execution_adrs_product_key_uq` ON `product_execution_adrs` (`product_id`,`key`);--> statement-breakpoint
CREATE INDEX `execution_adrs_build_sheet_idx` ON `product_execution_adrs` (`build_sheet_id`);--> statement-breakpoint
CREATE INDEX `execution_adrs_product_status_idx` ON `product_execution_adrs` (`product_id`,`status`);--> statement-breakpoint
CREATE INDEX `execution_adrs_product_build_sheet_status_idx` ON `product_execution_adrs` (`product_id`,`build_sheet_id`,`status`);--> statement-breakpoint
CREATE TABLE `product_execution_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`initiative_id` text,
	`slice_id` text,
	`build_sheet_id` text NOT NULL,
	`title` text NOT NULL,
	`plan_markdown` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`supersedes_execution_plan_id` text,
	`approved_by` text,
	`approved_at` text,
	`created_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `product_products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`build_sheet_id`) REFERENCES `product_slice_build_sheets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`supersedes_execution_plan_id`) REFERENCES `product_execution_plans`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `execution_plans_build_sheet_idx` ON `product_execution_plans` (`build_sheet_id`);--> statement-breakpoint
CREATE INDEX `execution_plans_slice_idx` ON `product_execution_plans` (`slice_id`);--> statement-breakpoint
CREATE INDEX `execution_plans_product_status_idx` ON `product_execution_plans` (`product_id`,`status`);--> statement-breakpoint
CREATE INDEX `execution_plans_product_build_sheet_idx` ON `product_execution_plans` (`product_id`,`build_sheet_id`);--> statement-breakpoint
CREATE INDEX `execution_plans_supersedes_idx` ON `product_execution_plans` (`supersedes_execution_plan_id`);--> statement-breakpoint
CREATE TABLE `product_execution_run_events` (
	`id` text PRIMARY KEY NOT NULL,
	`execution_run_id` text NOT NULL,
	`type` text DEFAULT 'note' NOT NULL,
	`body_markdown` text DEFAULT '' NOT NULL,
	`actor` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`execution_run_id`) REFERENCES `product_execution_runs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `execution_run_events_run_created_idx` ON `product_execution_run_events` (`execution_run_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `product_execution_runs` (
	`id` text PRIMARY KEY NOT NULL,
	`execution_plan_id` text NOT NULL,
	`attempt` integer NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`repo_ref` text,
	`base_branch` text,
	`branch_name` text,
	`worktree_path` text,
	`pr_url` text,
	`started_by` text,
	`started_at` text NOT NULL,
	`ended_at` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`execution_plan_id`) REFERENCES `product_execution_plans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `execution_runs_plan_attempt_uq` ON `product_execution_runs` (`execution_plan_id`,`attempt`);--> statement-breakpoint
CREATE INDEX `execution_runs_plan_status_idx` ON `product_execution_runs` (`execution_plan_id`,`status`);--> statement-breakpoint
CREATE INDEX `execution_runs_status_idx` ON `product_execution_runs` (`status`);--> statement-breakpoint
CREATE TABLE `product_initiative_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`initiative_id` text NOT NULL,
	`requirement_id` text NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `initiative_requirements_uq` ON `product_initiative_requirements` (`initiative_id`,`requirement_id`);--> statement-breakpoint
CREATE INDEX `initiative_requirements_initiative_idx` ON `product_initiative_requirements` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `initiative_requirements_requirement_idx` ON `product_initiative_requirements` (`requirement_id`);--> statement-breakpoint
CREATE TABLE `product_initiative_workflows` (
	`id` text PRIMARY KEY NOT NULL,
	`initiative_id` text NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`primary_role` text,
	`goal` text,
	`tier` text,
	`maturity_target` text,
	`owner` text,
	`status` text DEFAULT 'stub' NOT NULL,
	`linked_fr_nfr` text DEFAULT '[]' NOT NULL,
	`notes` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `initiative_workflows_initiative_key_uq` ON `product_initiative_workflows` (`initiative_id`,`key`);--> statement-breakpoint
CREATE INDEX `initiative_workflows_initiative_idx` ON `product_initiative_workflows` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `initiative_workflows_status_idx` ON `product_initiative_workflows` (`initiative_id`,`status`);--> statement-breakpoint
CREATE TABLE `product_initiatives` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `product_products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `initiatives_product_key_uq` ON `product_initiatives` (`product_id`,`key`);--> statement-breakpoint
CREATE INDEX `initiatives_product_idx` ON `product_initiatives` (`product_id`);--> statement-breakpoint
CREATE TABLE `product_outcomes` (
	`id` text PRIMARY KEY NOT NULL,
	`product_brief_id` text NOT NULL,
	`key` text NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`success_signals` text DEFAULT '[]' NOT NULL,
	`guardrail_signals` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`product_brief_id`) REFERENCES `product_product_briefs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `outcomes_brief_key_uq` ON `product_outcomes` (`product_brief_id`,`key`);--> statement-breakpoint
CREATE INDEX `outcomes_brief_sort_idx` ON `product_outcomes` (`product_brief_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `product_product_briefs` (
	`id` text PRIMARY KEY NOT NULL,
	`initiative_id` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`problem_statement` text,
	`target_roles` text DEFAULT '[]' NOT NULL,
	`scope_in` text DEFAULT '[]' NOT NULL,
	`scope_out` text DEFAULT '[]' NOT NULL,
	`constraints` text DEFAULT '[]' NOT NULL,
	`assumptions` text DEFAULT '[]' NOT NULL,
	`dependencies` text DEFAULT '[]' NOT NULL,
	`risks` text DEFAULT '[]' NOT NULL,
	`blockers` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `product_briefs_initiative_uq` ON `product_product_briefs` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `product_briefs_initiative_idx` ON `product_product_briefs` (`initiative_id`);--> statement-breakpoint
CREATE TABLE `product_products` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_slug_uq` ON `product_products` (`slug`);--> statement-breakpoint
CREATE TABLE `product_release_ops_note_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`release_ops_notes_id` text NOT NULL,
	`kind` text DEFAULT 'note' NOT NULL,
	`title` text NOT NULL,
	`body_markdown` text DEFAULT '' NOT NULL,
	`data` text DEFAULT '{}' NOT NULL,
	`created_by` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`release_ops_notes_id`) REFERENCES `product_release_ops_notes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `release_ops_note_entries_notes_created_idx` ON `product_release_ops_note_entries` (`release_ops_notes_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `release_ops_note_entries_notes_kind_created_idx` ON `product_release_ops_note_entries` (`release_ops_notes_id`,`kind`,`created_at`);--> statement-breakpoint
CREATE TABLE `product_release_ops_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`initiative_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `release_ops_notes_initiative_uq` ON `product_release_ops_notes` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `release_ops_notes_initiative_idx` ON `product_release_ops_notes` (`initiative_id`);--> statement-breakpoint
CREATE TABLE `product_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`key` text NOT NULL,
	`kind` text NOT NULL,
	`statement` text NOT NULL,
	`proof_hook` text DEFAULT '{}' NOT NULL,
	`failure_modes` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deprecated_at` text,
	FOREIGN KEY (`product_id`) REFERENCES `product_products`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `requirements_product_key_uq` ON `product_requirements` (`product_id`,`key`);--> statement-breakpoint
CREATE INDEX `requirements_product_kind_idx` ON `product_requirements` (`product_id`,`kind`);--> statement-breakpoint
CREATE TABLE `product_slice_build_sheets` (
	`id` text PRIMARY KEY NOT NULL,
	`slice_id` text NOT NULL,
	`decision_bullets` text DEFAULT '[]' NOT NULL,
	`risks` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slice_build_sheets_slice_uq` ON `product_slice_build_sheets` (`slice_id`);--> statement-breakpoint
CREATE INDEX `slice_build_sheets_slice_idx` ON `product_slice_build_sheets` (`slice_id`);--> statement-breakpoint
CREATE TABLE `product_slice_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`slice_id` text NOT NULL,
	`requirement_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slice_requirements_uq` ON `product_slice_requirements` (`slice_id`,`requirement_id`);--> statement-breakpoint
CREATE INDEX `slice_requirements_slice_idx` ON `product_slice_requirements` (`slice_id`);--> statement-breakpoint
CREATE INDEX `slice_requirements_requirement_idx` ON `product_slice_requirements` (`requirement_id`);--> statement-breakpoint
CREATE TABLE `product_slice_stories` (
	`id` text PRIMARY KEY NOT NULL,
	`build_sheet_id` text NOT NULL,
	`key` text,
	`title` text NOT NULL,
	`description` text,
	`acceptance_criteria` text DEFAULT '{}' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`build_sheet_id`) REFERENCES `product_slice_build_sheets`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `slice_stories_build_sheet_idx` ON `product_slice_stories` (`build_sheet_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `slice_stories_build_sheet_sort_uq` ON `product_slice_stories` (`build_sheet_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `product_slice_story_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`story_id` text NOT NULL,
	`requirement_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`story_id`) REFERENCES `product_slice_stories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slice_story_requirements_uq` ON `product_slice_story_requirements` (`story_id`,`requirement_id`);--> statement-breakpoint
CREATE INDEX `slice_story_requirements_story_idx` ON `product_slice_story_requirements` (`story_id`);--> statement-breakpoint
CREATE INDEX `slice_story_requirements_requirement_idx` ON `product_slice_story_requirements` (`requirement_id`);--> statement-breakpoint
CREATE TABLE `product_slice_story_workflow_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`story_id` text NOT NULL,
	`workflow_step_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`story_id`) REFERENCES `product_slice_stories`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workflow_step_id`) REFERENCES `product_workflow_steps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slice_story_workflow_steps_uq` ON `product_slice_story_workflow_steps` (`story_id`,`workflow_step_id`);--> statement-breakpoint
CREATE INDEX `slice_story_workflow_steps_story_idx` ON `product_slice_story_workflow_steps` (`story_id`);--> statement-breakpoint
CREATE INDEX `slice_story_workflow_steps_step_idx` ON `product_slice_story_workflow_steps` (`workflow_step_id`);--> statement-breakpoint
CREATE TABLE `product_slice_tasks` (
	`id` text PRIMARY KEY NOT NULL,
	`story_id` text NOT NULL,
	`category` text NOT NULL,
	`title` text NOT NULL,
	`status` text DEFAULT 'todo' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`story_id`) REFERENCES `product_slice_stories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `slice_tasks_story_idx` ON `product_slice_tasks` (`story_id`);--> statement-breakpoint
CREATE INDEX `slice_tasks_story_category_idx` ON `product_slice_tasks` (`story_id`,`category`);--> statement-breakpoint
CREATE UNIQUE INDEX `slice_tasks_story_category_sort_uq` ON `product_slice_tasks` (`story_id`,`category`,`sort_order`);--> statement-breakpoint
CREATE TABLE `product_slice_workflow_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`slice_id` text NOT NULL,
	`workflow_step_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`slice_id`) REFERENCES `product_slices`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`workflow_step_id`) REFERENCES `product_workflow_steps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slice_workflow_steps_uq` ON `product_slice_workflow_steps` (`slice_id`,`workflow_step_id`);--> statement-breakpoint
CREATE INDEX `slice_workflow_steps_slice_idx` ON `product_slice_workflow_steps` (`slice_id`);--> statement-breakpoint
CREATE INDEX `slice_workflow_steps_step_idx` ON `product_slice_workflow_steps` (`workflow_step_id`);--> statement-breakpoint
CREATE TABLE `product_slices` (
	`id` text PRIMARY KEY NOT NULL,
	`initiative_id` text NOT NULL,
	`key` text NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`maturity_tag` text,
	`demo` text,
	`included_summary` text DEFAULT '{}' NOT NULL,
	`backend_scope` text DEFAULT '{}' NOT NULL,
	`data_scope` text DEFAULT '{}' NOT NULL,
	`integrations` text DEFAULT '{}' NOT NULL,
	`observability` text DEFAULT '{}' NOT NULL,
	`rollout` text DEFAULT '{}' NOT NULL,
	`rollback` text DEFAULT '{}' NOT NULL,
	`exclusions` text DEFAULT '[]' NOT NULL,
	`dod` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`initiative_id`) REFERENCES `product_initiatives`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `slices_initiative_key_uq` ON `product_slices` (`initiative_id`,`key`);--> statement-breakpoint
CREATE INDEX `slices_initiative_idx` ON `product_slices` (`initiative_id`);--> statement-breakpoint
CREATE INDEX `slices_status_idx` ON `product_slices` (`initiative_id`,`status`);--> statement-breakpoint
CREATE TABLE `product_workflow_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_id` text NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`summary` text,
	`proof_notes` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`workflow_id`) REFERENCES `product_initiative_workflows`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_cards_workflow_version_uq` ON `product_workflow_cards` (`workflow_id`,`version`);--> statement-breakpoint
CREATE INDEX `workflow_cards_workflow_active_idx` ON `product_workflow_cards` (`workflow_id`,`is_active`);--> statement-breakpoint
CREATE TABLE `product_workflow_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_id` text NOT NULL,
	`requirement_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`workflow_id`) REFERENCES `product_initiative_workflows`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_requirements_uq` ON `product_workflow_requirements` (`workflow_id`,`requirement_id`);--> statement-breakpoint
CREATE INDEX `workflow_requirements_workflow_idx` ON `product_workflow_requirements` (`workflow_id`);--> statement-breakpoint
CREATE INDEX `workflow_requirements_requirement_idx` ON `product_workflow_requirements` (`requirement_id`);--> statement-breakpoint
CREATE TABLE `product_workflow_step_failures` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_step_id` text NOT NULL,
	`type` text NOT NULL,
	`behavior` text NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`workflow_step_id`) REFERENCES `product_workflow_steps`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `workflow_step_failures_step_idx` ON `product_workflow_step_failures` (`workflow_step_id`);--> statement-breakpoint
CREATE INDEX `workflow_step_failures_step_type_idx` ON `product_workflow_step_failures` (`workflow_step_id`,`type`);--> statement-breakpoint
CREATE TABLE `product_workflow_step_requirements` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_step_id` text NOT NULL,
	`requirement_id` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`workflow_step_id`) REFERENCES `product_workflow_steps`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requirement_id`) REFERENCES `product_requirements`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_step_requirements_uq` ON `product_workflow_step_requirements` (`workflow_step_id`,`requirement_id`);--> statement-breakpoint
CREATE INDEX `workflow_step_requirements_step_idx` ON `product_workflow_step_requirements` (`workflow_step_id`);--> statement-breakpoint
CREATE INDEX `workflow_step_requirements_requirement_idx` ON `product_workflow_step_requirements` (`requirement_id`);--> statement-breakpoint
CREATE TABLE `product_workflow_steps` (
	`id` text PRIMARY KEY NOT NULL,
	`workflow_card_id` text NOT NULL,
	`step_number` integer NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`proof_notes` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`workflow_card_id`) REFERENCES `product_workflow_cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workflow_steps_card_step_uq` ON `product_workflow_steps` (`workflow_card_id`,`step_number`);--> statement-breakpoint
CREATE INDEX `workflow_steps_card_idx` ON `product_workflow_steps` (`workflow_card_id`);