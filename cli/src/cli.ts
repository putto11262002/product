#!/usr/bin/env bun

import { defineCommand, runMain } from "citty";

// Domain commands (new structure)
import { productCommand } from "./commands/product";
import { initiativeCommand } from "./commands/initiative";
import { outcomeCommand } from "./commands/outcome";
import { requirementCommand } from "./commands/requirement";
import { workflowCommand } from "./commands/workflow";
import { sliceCommand } from "./commands/slice";
import { buildSheetCommand } from "./commands/build-sheet";
import { adrCommand } from "./commands/adr";
import { executionPlanCommand } from "./commands/execution-plan";
import { executionAdrCommand } from "./commands/execution-adr";
import { executionRunCommand } from "./commands/execution-run";
import { opsNotesCommand } from "./commands/ops-notes";

const main = defineCommand({
  meta: {
    name: "product",
    version: "0.2.0",
    description: "Product docs CLI - manages product documentation in SQLite",
  },
  subCommands: {
    // Core product management
    product: productCommand,
    initiative: initiativeCommand,
    outcome: outcomeCommand,
    requirement: requirementCommand,

    // Layer 2: Workflows & Slices
    workflow: workflowCommand,
    slice: sliceCommand,

    // Layer 3: Build sheets
    "build-sheet": buildSheetCommand,

    // Decisions
    adr: adrCommand,

    // Execution layer
    "execution-plan": executionPlanCommand,
    "execution-adr": executionAdrCommand,
    "execution-run": executionRunCommand,

    // Operations
    "ops-notes": opsNotesCommand,
  },
});

runMain(main);
