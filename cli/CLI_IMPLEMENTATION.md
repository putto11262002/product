# CLI Implementation Guide

## High-Level Architecture

### Package Structure
```
cli/
├── src/
│   ├── cli.ts              # Main entry point - imports all commands
│   ├── output.ts           # Markdown output helpers (mdHeading, mdTable, mdList, mdCodeBlock)
│   ├── errors.ts           # Error formatting (printValidationError, printNotFound, etc.)
│   ├── context.ts          # Repo context loader (.product.json)
│   ├── resolve.ts          # ID resolution (key -> ID via services)
│   └── commands/
│       ├── product/        # product create, product list
│       ├── initiative/     # initiative init, list, show
│       ├── outcome/        # outcome set
│       ├── requirement/    # requirement upsert, target, list, show
│       ├── workflow/       # workflow upsert, status, publish, list, show
│       ├── slice/          # slice upsert, status, inclusions, list, show
│       ├── build-sheet/    # build-sheet init, meta, stories, show
│       ├── adr/            # adr request, resolution, approve, refs, list, show
│       ├── execution-plan/ # execution-plan draft, approve, cancel, list, show
│       ├── execution-adr/  # execution-adr request, option, approve, reconcile, list, show
│       ├── execution-run/  # execution-run start, event, end, list, show
│       └── ops-notes/      # ops-notes init, append, list
```

### Dependencies
- `citty` - CLI framework (already installed)
- `@sabai/product` - Core services (workspace dependency)

### Key Changes from Old CLI
1. **NO HTTP client** - Use `@sabai/product` services directly
2. **NO `client.ts`** - Remove HTTP layer entirely
3. **Direct SQLite** - Services connect to SQLite via `createServices(dbPath)`

## Shared Utilities

### output.ts - Markdown Output
```typescript
export function mdHeading(text: string, level: 1 | 2 | 3 = 2): void {
  const prefix = "#".repeat(level);
  console.log(`${prefix} ${text}\n`);
}

export function mdTable(headers: string[], rows: string[][]): void {
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`|${headers.map(() => "---").join("|")}|`);
  for (const row of rows) {
    console.log(`| ${row.join(" | ")} |`);
  }
  console.log("");
}

export function mdKeyValue(pairs: [string, string][]): void {
  console.log("| Field | Value |");
  console.log("|-------|-------|");
  for (const [k, v] of pairs) {
    console.log(`| ${k} | ${v} |`);
  }
  console.log("");
}

export function mdCodeBlock(content: string, lang = ""): void {
  console.log(`\`\`\`${lang}`);
  console.log(content);
  console.log("```\n");
}

export function mdList(items: string[]): void {
  for (const item of items) {
    console.log(`- ${item}`);
  }
  console.log("");
}
```

### errors.ts - Error Handling
```typescript
import { ZodError } from "zod";
import { ServiceError } from "@sabai/product";

export function printError(error: unknown): void {
  if (error instanceof ZodError) {
    console.log("## Error: Validation Failed\n");
    console.log("| Field | Message |");
    console.log("|-------|---------|");
    for (const issue of error.issues) {
      const path = issue.path.join(".") || "(root)";
      console.log(`| ${path} | ${issue.message} |`);
    }
    console.log("");
    process.exitCode = 1;
    return;
  }

  if (error instanceof ServiceError) {
    const exitCodes: Record<string, number> = {
      NOT_FOUND: 2,
      VALIDATION: 1,
      INVARIANT_VIOLATION: 3,
    };
    console.log(`## Error: ${error.code}\n`);
    console.log(error.message);
    if (error.details) {
      console.log("\n```json");
      console.log(JSON.stringify(error.details, null, 2));
      console.log("```\n");
    }
    process.exitCode = exitCodes[error.code] ?? 1;
    return;
  }

  console.log("## Error: Unexpected\n");
  console.log(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
```

### context.ts - Repo Context
```typescript
import { readFile } from "node:fs/promises";
import { join } from "node:path";

interface RepoContext {
  version: number;
  productId: string;
}

let cached: RepoContext | null = null;

export async function getRepoContext(): Promise<RepoContext> {
  if (cached) return cached;
  try {
    const path = join(process.cwd(), ".product.json");
    const text = await readFile(path, "utf8");
    cached = JSON.parse(text);
    return cached!;
  } catch {
    cached = { version: 1, productId: "" };
    return cached;
  }
}
```

### services.ts - Services Factory
```typescript
import { createServices, destroyServices, type Services } from "@sabai/product";

let services: Services | null = null;

export function getServices(): Services {
  if (services) return services;
  const dbPath = process.env.PRODUCT_DB_PATH ?? "./data/product.db";
  services = createServices(dbPath);
  return services;
}

export function cleanup(): void {
  destroyServices();
  services = null;
}
```

## Command Pattern

Each command follows this structure:

```typescript
import { defineCommand } from "citty";
import { getServices } from "../../services";
import { mdHeading, mdKeyValue } from "../../output";
import { printError } from "../../errors";

export const myCommand = defineCommand({
  meta: {
    name: "my-command",
    description: "Does something useful",
  },
  args: {
    key: {
      type: "string",
      description: "The key",
      required: true,
    },
    name: {
      type: "string",
      description: "The name",
      required: true,
    },
    note: {
      type: "string",
      description: "A note (repeatable)",
      required: false,
    },
  },
  async run({ args }) {
    try {
      const { product } = getServices();

      // Handle repeatable args - citty passes them as array or single value
      const notes = Array.isArray(args.note) ? args.note : args.note ? [args.note] : [];

      const result = await product.someMethod({
        key: args.key as string,
        name: args.name as string,
        notes,
      });

      mdHeading("Created Thing");
      mdKeyValue([
        ["id", result.id],
        ["key", args.key as string],
      ]);

      process.exitCode = 0;
    } catch (error) {
      printError(error);
    }
  },
});
```

## Domain Command Structure

Each domain folder has:
```
commands/<domain>/
├── index.ts      # Exports the domain command with subcommands
├── create.ts     # Individual action (if applicable)
├── list.ts       # List action
├── show.ts       # Show action
└── ...           # Other actions
```

### Domain index.ts Pattern
```typescript
import { defineCommand } from "citty";
import { createCommand } from "./create";
import { listCommand } from "./list";

export const domainCommand = defineCommand({
  meta: {
    name: "domain",
    description: "Manage domain entities",
  },
  subCommands: {
    create: createCommand,
    list: listCommand,
  },
});
```

## CLI Entry Point (cli.ts)

```typescript
#!/usr/bin/env bun
import { defineCommand, runMain } from "citty";
import { productCommand } from "./commands/product";
import { initiativeCommand } from "./commands/initiative";
// ... other imports

const main = defineCommand({
  meta: {
    name: "product",
    version: "0.2.0",
    description: "Product docs CLI - manages product documentation in SQLite",
  },
  subCommands: {
    product: productCommand,
    initiative: initiativeCommand,
    outcome: outcomeCommand,
    requirement: requirementCommand,
    workflow: workflowCommand,
    slice: sliceCommand,
    "build-sheet": buildSheetCommand,
    adr: adrCommand,
    "execution-plan": executionPlanCommand,
    "execution-adr": executionAdrCommand,
    "execution-run": executionRunCommand,
    "ops-notes": opsNotesCommand,
  },
});

runMain(main);
```

## Success Criteria for Each Domain

1. **Type check passes**: `bun run type-check` exits 0
2. **CLI runs**: `bun run src/cli.ts <domain> --help` shows help
3. **Commands work**: Basic smoke test of each command

## Enum Values Reference

```typescript
// From @sabai/product schema/enums
initiativeStatusValues = ["planned", "active", "shipped", "archived"]
productBriefStatusValues = ["draft", "active", "locked", "deprecated"]
requirementKindValues = ["FR", "NFR"]
initiativeRequirementDispositionValues = ["included", "deferred", "out_of_scope"]
workflowStatusValues = ["stub", "active", "shipped", "deprecated"]
workflowFailureTypeValues = ["permission_denied", "validation_failed", "conflict", "unavailable", "partial_completion", "other"]
sliceStatusValues = ["planned", "active", "shipped", "deprecated"]
sliceTaskCategoryValues = ["ux", "contract", "data", "backend", "frontend", "tests", "telemetry", "rollout"]
sliceTaskStatusValues = ["todo", "in_progress", "done", "cancelled"]
executionPlanStatusValues = ["draft", "approved", "superseded", "canceled"]
executionAdrStatusValues = ["pending", "approved", "archived"]
executionRunStatusValues = ["active", "merged", "closed", "canceled"]
decisionStatusValues = ["draft", "researching", "resolutions_ready", "accepted", "rejected", "proposed", "superseded", "deprecated"]
releaseOpsEntryKindValues = ["flag_ramp", "rollback", "dashboards_alerts", "failure_modes", "ownership_escalation", "runbook", "note"]
```

## File Input Helper

For commands that accept `--file` for complex JSON:

```typescript
import { readFile } from "node:fs/promises";

export async function readFileInput<T>(path: string): Promise<T> {
  const content = await readFile(path, "utf8");
  return JSON.parse(content) as T;
}

export async function readMarkdownFile(path: string): Promise<string> {
  return await readFile(path, "utf8");
}
```
