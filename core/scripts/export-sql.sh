#!/bin/bash

# Export SQLite database to SQL dump for Turso import
#
# Usage:
#   ./scripts/export-sql.sh > dump.sql
#   turso db import product-db dump.sql

set -e

SOURCE_DB_PATH="${SOURCE_DB_PATH:-$HOME/.product/sqlite.db}"

echo "-- Exporting SQLite database to SQL dump"
echo "-- Source: $SOURCE_DB_PATH"
echo "-- Date: $(date)"
echo ""

if [ ! -f "$SOURCE_DB_PATH" ]; then
    echo "Error: Database file not found: $SOURCE_DB_PATH"
    exit 1
fi

# Export schema and data
sqlite3 "$SOURCE_DB_PATH" << 'EOF'
-- Disable foreign keys during import
PRAGMA foreign_keys = OFF;

-- Export all tables
.mode insert product_products
SELECT * FROM product_products;

.mode insert product_initiatives
SELECT * FROM product_initiatives;

.mode insert product_product_briefs
SELECT * FROM product_product_briefs;

.mode insert product_outcomes
SELECT * FROM product_outcomes;

.mode insert product_requirements
SELECT * FROM product_requirements;

.mode insert product_initiative_requirements
SELECT * FROM product_initiative_requirements;

.mode insert product_initiative_workflows
SELECT * FROM product_initiative_workflows;

.mode insert product_workflow_cards
SELECT * FROM product_workflow_cards;

.mode insert product_workflow_steps
SELECT * FROM product_workflow_steps;

.mode insert product_workflow_step_failures
SELECT * FROM product_workflow_step_failures;

.mode insert product_workflow_requirements
SELECT * FROM product_workflow_requirements;

.mode insert product_workflow_step_requirements
SELECT * FROM product_workflow_step_requirements;

.mode insert product_slices
SELECT * FROM product_slices;

.mode insert product_slice_requirements
SELECT * FROM product_slice_requirements;

.mode insert product_slice_workflow_steps
SELECT * FROM product_slice_workflow_steps;

.mode insert product_slice_build_sheets
SELECT * FROM product_slice_build_sheets;

.mode insert product_slice_stories
SELECT * FROM product_slice_stories;

.mode insert product_slice_story_requirements
SELECT * FROM product_slice_story_requirements;

.mode insert product_slice_story_workflow_steps
SELECT * FROM product_slice_story_workflow_steps;

.mode insert product_slice_tasks
SELECT * FROM product_slice_tasks;

.mode insert product_execution_plans
SELECT * FROM product_execution_plans;

.mode insert product_execution_adrs
SELECT * FROM product_execution_adrs;

.mode insert product_execution_adr_options
SELECT * FROM product_execution_adr_options;

.mode insert product_execution_runs
SELECT * FROM product_execution_runs;

.mode insert product_execution_run_events
SELECT * FROM product_execution_run_events;

.mode insert product_decisions
SELECT * FROM product_decisions;

.mode insert product_decision_resolutions
SELECT * FROM product_decision_resolutions;

.mode insert product_decision_events
SELECT * FROM product_decision_events;

.mode insert product_decision_refs
SELECT * FROM product_decision_refs;

.mode insert product_release_ops_notes
SELECT * FROM product_release_ops_notes;

.mode insert product_release_ops_note_entries
SELECT * FROM product_release_ops_note_entries;

-- Re-enable foreign keys
PRAGMA foreign_keys = ON;
EOF

echo ""
echo "-- Export completed"
