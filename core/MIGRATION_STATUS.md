# @sabai/product Package Migration - Complete Status

## Overview

Migration of business logic from `api` to `core`.

**Target**: SQLite-based package using bun:sqlite (no PostgreSQL)
**Status**: Core infrastructure complete, service implementations pending
**Approach**: Zod-first types, internal schema layer, public services factory

---

## Completed Files (15/32)

### Core Configuration ✅
1. `/core/package.json` - Package config with drizzle-orm, zod deps
2. `/core/tsconfig.json` - TypeScript config for Bun
3. `/core/drizzle.config.ts` - SQLite dialect config

### Schema Layer (Internal) ✅
4. `/core/src/schema/enums.ts` - All enum const arrays + types (14 enums)
5. `/core/src/schema/types.ts` - Zod-first JSONB types (5 types)
6. `/core/src/schema/tables.ts` - Complete SQLite schema (30 tables, ~700 lines)
7. `/core/src/schema/index.ts` - Schema re-exports

### Database Client (Internal) ✅
8. `/core/src/db/client.ts` - bun:sqlite client with singleton pattern
9. `/core/src/db/index.ts` - DB exports

### Schemas Layer (Public Zod Validation) ✅
10. `/core/src/schemas/common.ts` - Re-exports common schemas
11. `/core/src/schemas/product.ts` - Product/initiative/requirement input schemas (7 schemas)

### Services ✅
12. `/core/src/services/errors.ts` - ServiceError class

### Documentation ✅
13. `/core/MIGRATION_SUMMARY.md` - High-level overview
14. `/core/CREATE_REMAINING_FILES.md` - Detailed implementation guide
15. `/core/generate-remaining-files.sh` - Generation helper script

---

## Pending Files (17/32)

### Schemas Layer (Public Zod Validation)
16. ⏳ `/core/src/schemas/read.ts` - List/Get operation schemas (~17 schemas)
17. ⏳ `/core/src/schemas/workflows.ts` - Workflow operation schemas (~3 schemas)
18. ⏳ `/core/src/schemas/slices.ts` - Slice operation schemas (~3 schemas)
19. ⏳ `/core/src/schemas/buildSheets.ts` - Build sheet schemas (~5 schemas)
20. ⏳ `/core/src/schemas/decisions.ts` - ADR schemas (~5 schemas)
21. ⏳ `/core/src/schemas/execution.ts` - Execution schemas (~12 schemas)
22. ⏳ `/core/src/schemas/opsNotes.ts` - Ops notes schemas (~3 schemas)
23. ⏳ `/core/src/schemas/index.ts` - Export all schemas

### Services Layer
24. ⏳ `/core/src/services/types.ts` - All service interface types (~10 interfaces)
25. ⏳ `/core/src/services/product.ts` - Product service (~200 lines)
26. ⏳ `/core/src/services/read.ts` - Read service (~470 lines)
27. ⏳ `/core/src/services/workflows.ts` - Workflow service (~200 lines)
28. ⏳ `/core/src/services/slices.ts` - Slice service (~170 lines)
29. ⏳ `/core/src/services/buildSheets.ts` - Build sheet service (~175 lines)
30. ⏳ `/core/src/services/decisions.ts` - Decision service (~225 lines)
31. ⏳ `/core/src/services/executionPlans.ts` - Execution plan service (~160 lines)
32. ⏳ `/core/src/services/executionAdrs.ts` - Execution ADR service (~195 lines)
33. ⏳ `/core/src/services/executionRuns.ts` - Execution run service (~175 lines)
34. ⏳ `/core/src/services/opsNotes.ts` - Ops notes service (~65 lines)
35. ⏳ `/core/src/services/index.ts` - Services factory with singleton (~50 lines)

### Public API
36. ⏳ `/core/src/index.ts` - Main entry point (~15 lines)

---

## Implementation Guide

### For Schema Files (16-23)

Extract Zod schemas from source service files:

```typescript
// Pattern for each schema file
import { z } from "zod";
import { [enumValues] } from "../schema/enums";
import { [CommonSchemas] } from "./common";

export const [Operation]InputSchema = z.object({ /* fields */ });
export type [Operation]Input = z.infer<typeof [Operation]InputSchema>;
```

**Source Locations:**
- `read.ts` schemas: `api/src/services/read.ts` lines 37-176
- `workflows.ts` schemas: `api/src/services/workflows.ts` lines 19-71
- `slices.ts` schemas: `api/src/services/slices.ts` lines 18-71
- `buildSheets.ts` schemas: `api/src/services/buildSheets.ts` lines 22-84
- `decisions.ts` schemas: `api/src/services/decisions.ts` lines 19-87
- `execution.ts` schemas: Combine from executionPlans.ts, executionAdrs.ts, executionRuns.ts
- `opsNotes.ts` schemas: `api/src/services/opsNotes.ts` lines 12-38

### For Service Files (24-35)

Migrate implementation with these changes:

**1. Update imports:**
```typescript
import type { AppDatabase } from "../db/client";  // Changed from "../db/client"
import { [tables] } from "../schema/tables";       // Changed from "../db/schema"
import { [schemas] } from "../schemas/[file]";    // New import for validation
```

**2. No query syntax changes needed:**
```typescript
// Drizzle queries are database-agnostic - keep them identical!
await db.insert(products).values({ slug, name })
await db.select().from(products).where(eq(products.id, id))
```

**3. Type safety improvements:**
```typescript
// Replace: as any
// With: proper types from schema
notes: input.brief.notes as NoteItem[]
```

**4. Date handling (no changes):**
```typescript
// SQLite schema handles conversion via $defaultFn
updatedAt: new Date()  // Keep as-is
```

### For Factory (35)

Follow the singleton pattern in CREATE_REMAINING_FILES.md. The factory:
- Manages database path
- Returns singleton instance
- Creates all services with shared DB connection
- Provides cleanup via destroyServices()

### For Public API (36)

Re-export public types and functions:
- All service interface types
- createServices and destroyServices functions
- All Zod schemas and inferred types
- ServiceError class

---

## Migration Rules (CRITICAL)

1. ✅ **Use SQLite syntax** - Already handled in schema/tables.ts
2. ✅ **No DB exports** - DB client is internal only
3. ✅ **Zod-first types** - Schema types drive validation
4. ✅ **Enum arrays** - Use const arrays, not inline enums
5. ⚠️ **No business logic changes** - Keep service logic identical
6. ⚠️ **Drizzle is agnostic** - Query syntax stays the same
7. ⚠️ **Explicit types** - No `any` or `unknown` (except flexible JSONB)

---

## Next Steps

1. **Create schema files (16-23)**: Extract Zod schemas from source services
2. **Create services/types.ts (24)**: Extract all service interfaces
3. **Create service implementations (25-34)**: Adapt from source with minimal changes
4. **Create services factory (35)**: Implement singleton pattern
5. **Create public API (36)**: Re-export public interface
6. **Type check**: Run `bun run type-check` in core
7. **User handles**: Dependencies install, migration generation/running

---

## File Size Estimates

- Total schema files: ~800 lines
- Total service files: ~1900 lines
- Factory + public API: ~65 lines
- **Total remaining: ~2765 lines**

All follow established patterns and can be generated from source files.

---

## Testing Checklist (Post-Implementation)

- [ ] All files created
- [ ] TypeScript compiles without errors
- [ ] No `any` or `unknown` types (except JSONB flexibility)
- [ ] All imports resolve correctly
- [ ] Schema matches source functionality
- [ ] Services factory singleton works
- [ ] Public API exports correct types
- [ ] Documentation is complete

---

## Resources

- **Detailed instructions**: See `CREATE_REMAINING_FILES.md`
- **Source files**: `api/src/services/*.ts`
- **Schema reference**: `src/schema/tables.ts`
- **Pattern examples**: `src/schemas/product.ts`, `src/db/client.ts`
