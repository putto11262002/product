# Instructions for Creating Remaining Migration Files

This document provides the exact structure needed to complete the migration. All files follow established patterns from the source code.

## Files Completed So Far

✅ Core configuration (package.json, tsconfig.json, drizzle.config.ts)
✅ Schema layer (enums.ts, types.ts, tables.ts, index.ts)
✅ Database client (client.ts, index.ts)
✅ Services errors (errors.ts)
✅ Schemas (common.ts, product.ts)

## Remaining Files to Create

### 1. Schemas Layer (`src/schemas/`)

Each schema file extracts Zod validation from corresponding service files. Use this pattern:

**Template for schema files:**
```typescript
import { z } from "zod";
import { [enumValues] } from "../schema/enums";
import { [CommonSchemas] } from "./common";

export const [OperationName]InputSchema = z.object({
  // ... fields
});
export type [OperationName]Input = z.infer<typeof [OperationName]InputSchema>;
```

#### `/src/schemas/read.ts`
Extract from `api/src/services/read.ts` (lines 37-176):
- ListProductsInputSchema
- ListInitiativesInputSchema
- GetInitiativeLayer1InputSchema
- ListWorkflowsInputSchema
- GetWorkflowInputSchema
- ListSlicesInputSchema
- GetSliceInputSchema
- GetBuildSheetInputSchema
- ListExecutionPlansInputSchema
- GetExecutionPlanInputSchema
- ListExecutionAdrsInputSchema
- GetExecutionAdrInputSchema
- ListExecutionRunsInputSchema
- GetExecutionRunInputSchema
- ListAdrsInputSchema
- GetRequirementInputSchema
- GetAdrInputSchema

#### `/src/schemas/workflows.ts`
Extract from `api/src/services/workflows.ts` (lines 19-71):
- UpsertWorkflowInputSchema
- PublishWorkflowCardInputSchema
- SetWorkflowStatusInputSchema

#### `/src/schemas/slices.ts`
Extract from `api/src/services/slices.ts` (lines 18-71):
- UpsertSliceInputSchema
- SetSliceStatusInputSchema
- SetSliceInclusionsInputSchema

#### `/src/schemas/buildSheets.ts`
Extract from `api/src/services/buildSheets.ts` (lines 22-84):
- InitBuildSheetInputSchema
- SetBuildSheetMetaInputSchema
- SliceTaskInputSchema
- SliceStoryInputSchema
- SetBuildSheetStoriesInputSchema

#### `/src/schemas/decisions.ts`
Extract from `api/src/services/decisions.ts` (lines 19-87):
- RequestAdrInputSchema
- AppendResolutionInputSchema
- ApproveAdrInputSchema
- DecisionRefTargetSchema
- SetAdrRefsInputSchema

#### `/src/schemas/execution.ts`
Combine execution-related schemas from:
- `executionPlans.ts` (lines 7-28)
- `executionAdrs.ts` (lines 8-58)
- `executionRuns.ts` (lines 7-45)

Schemas to include:
- DraftExecutionPlanInputSchema
- ApproveExecutionPlanInputSchema
- CancelExecutionPlanInputSchema
- RequestExecutionAdrInputSchema
- AppendExecutionAdrOptionInputSchema
- ApproveExecutionAdrInputSchema
- ReconcileExecutionAdrInputSchema
- ArchiveExecutionAdrInputSchema
- StartExecutionRunInputSchema
- SetExecutionRunLinksInputSchema
- SetExecutionRunStatusInputSchema
- AppendExecutionRunNoteInputSchema

#### `/src/schemas/opsNotes.ts`
Extract from `api/src/services/opsNotes.ts` (lines 12-38):
- InitOpsNotesInputSchema
- AppendOpsNoteEntryInputSchema
- ListOpsNoteEntriesInputSchema

#### `/src/schemas/index.ts`
```typescript
// Re-export all schemas
export * from "./common";
export * from "./product";
export * from "./read";
export * from "./workflows";
export * from "./slices";
export * from "./buildSheets";
export * from "./decisions";
export * from "./execution";
export * from "./opsNotes";
```

### 2. Services Layer (`src/services/`)

#### `/src/services/types.ts`
Extract all service interface types from the source files. Pattern:
```typescript
export type ProductService = {
  createProduct(input: CreateProductInput): Promise<{ id: string }>;
  // ... other methods
};
// Repeat for all services
```

Extract from:
- product.ts (lines 136-150)
- read.ts (lines 178-280)
- workflows.ts (lines 73-79)
- slices.ts (lines 82-100)
- buildSheets.ts (lines 96-108)
- decisions.ts (lines 96-101)
- executionPlans.ts (lines 38-42)
- executionAdrs.ts (lines 70-76)
- executionRuns.ts (lines 52-57)
- opsNotes.ts (lines 40-51)

#### Service Implementation Files

For each service file (`product.ts`, `read.ts`, `workflows.ts`, etc.), follow this migration pattern:

**1. Update imports:**
```typescript
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { AppDatabase } from "../db/client";
import { [tables] } from "../schema/tables";
import { ServiceError } from "./errors";
import { [schemas] } from "../schemas/[schemaFile]";
```

**2. Convert database access:**
- Change `sql = postgres(url)` → `sqlite = new Database(path)` (already in client.ts)
- No need to change query syntax - Drizzle handles this

**3. Convert timestamp handling:**
- `new Date()` → `new Date()` (keep as-is, SQLite stores as ISO strings)
- Drizzle handles the conversion via `$defaultFn`

**4. Keep all business logic identical:**
- Transactions work the same way
- Query patterns are identical
- Error handling is identical

**Example migration for product.ts:**
```typescript
// Original postgres version had:
await db.insert(products).values({ slug, name })

// SQLite version (IDENTICAL):
await db.insert(products).values({ slug, name })
// Drizzle handles differences internally!
```

#### `/src/services/product.ts`
- Import schemas from `../schemas/product`
- Copy implementation from source (lines 152-355)
- Change type casts from `as any` to proper types
- Update date handling: keep `new Date()` for updates

#### `/src/services/read.ts`
- Import schemas from `../schemas/read`
- Copy implementation from source (lines 282-749)
- No major changes needed - Drizzle queries are database-agnostic

#### `/src/services/workflows.ts`
- Import schemas from `../schemas/workflows`
- Copy implementation from source (lines 93-294)
- Keep validation logic identical

#### `/src/services/slices.ts`
- Import schemas from `../schemas/slices`
- Copy implementation from source (lines 102-273)

#### `/src/services/buildSheets.ts`
- Import schemas from `../schemas/buildSheets`
- Copy implementation from source (lines 136-310)

#### `/src/services/decisions.ts`
- Import schemas from `../schemas/decisions`
- Copy implementation from source (lines 103-326)

#### `/src/services/executionPlans.ts`
- Import schemas from `../schemas/execution`
- Copy implementation from source (lines 70-228)

#### `/src/services/executionAdrs.ts`
- Import schemas from `../schemas/execution`
- Copy implementation from source (lines 78-272)

#### `/src/services/executionRuns.ts`
- Import schemas from `../schemas/execution`
- Copy implementation from source (lines 59-231)

#### `/src/services/opsNotes.ts`
- Import schemas from `../schemas/opsNotes`
- Copy implementation from source (lines 79-143)

#### `/src/services/index.ts`
```typescript
import { getDatabase, closeDatabase } from "../db";
import { createProductService } from "./product";
import { createReadService } from "./read";
import { createWorkflowService } from "./workflows";
import { createSliceService } from "./slices";
import { createBuildSheetService } from "./buildSheets";
import { createDecisionService } from "./decisions";
import { createExecutionPlanService } from "./executionPlans";
import { createExecutionAdrService } from "./executionAdrs";
import { createExecutionRunService } from "./executionRuns";
import { createOpsNotesService } from "./opsNotes";

import type {
  ProductService,
  ReadService,
  WorkflowService,
  SliceService,
  BuildSheetService,
  DecisionService,
  ExecutionPlanService,
  ExecutionAdrService,
  ExecutionRunService,
  OpsNotesService,
} from "./types";

export interface Services {
  product: ProductService;
  read: ReadService;
  workflows: WorkflowService;
  slices: SliceService;
  buildSheets: BuildSheetService;
  decisions: DecisionService;
  executionPlans: ExecutionPlanService;
  executionAdrs: ExecutionAdrService;
  executionRuns: ExecutionRunService;
  opsNotes: OpsNotesService;
}

let instance: Services | null = null;
let dbPath: string | null = null;

export function createServices(databasePath?: string): Services {
  const path = databasePath || "./data/product.db";

  if (instance && dbPath === path) return instance;

  const db = getDatabase(path);
  dbPath = path;

  instance = {
    product: createProductService(db),
    read: createReadService(db),
    workflows: createWorkflowService(db),
    slices: createSliceService(db),
    buildSheets: createBuildSheetService(db),
    decisions: createDecisionService(db),
    executionPlans: createExecutionPlanService(db),
    executionAdrs: createExecutionAdrService(db),
    executionRuns: createExecutionRunService(db),
    opsNotes: createOpsNotesService(db),
  };

  return instance;
}

export async function destroyServices(): Promise<void> {
  await closeDatabase();
  instance = null;
  dbPath = null;
}

export type { Services };
```

### 3. Public API (`src/index.ts`)

```typescript
// Service types
export type {
  ProductService,
  ReadService,
  WorkflowService,
  SliceService,
  BuildSheetService,
  DecisionService,
  ExecutionPlanService,
  ExecutionAdrService,
  ExecutionRunService,
  OpsNotesService,
} from "./services/types";

// Services factory
export { createServices, destroyServices, type Services } from "./services";

// All Zod schemas and inferred types
export * from "./schemas";

// Error class
export { ServiceError, type ServiceErrorCode } from "./services/errors";
```

## Key Migration Rules

1. **No type changes**: Keep all type signatures identical
2. **Drizzle is database-agnostic**: Query syntax doesn't change
3. **Schema references**: Import from `../schema/tables` (not `../db/schema`)
4. **Date handling**: Use `new Date()` for updates, let schema handle defaults
5. **Type safety**: Replace `as any` with proper types from schema
6. **No unknowns**: Use specific types for JSONB fields

## Testing Approach

After creating all files:
1. Run `bun install` in core
2. Run `bun run type-check` to verify TypeScript
3. DO NOT run migrations yet - user handles this

## File Count Summary

- Schemas: 9 files (1 done, 8 remaining)
- Services: 12 files (1 done, 11 remaining)
- Total remaining: 19 files

All files follow established patterns and can be created by following the templates above.
