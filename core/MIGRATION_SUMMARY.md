# Package Migration Summary

This document summarizes the `@sabai/product` core package migration from `api`.

## Completed Files

### Configuration
- ✅ `/core/package.json` - Package configuration with dependencies
- ✅ `/core/tsconfig.json` - TypeScript configuration
- ✅ `/core/drizzle.config.ts` - Drizzle SQLite configuration

### Schema (Internal)
- ✅ `/core/src/schema/enums.ts` - All enum arrays and types
- ✅ `/core/src/schema/types.ts` - Zod-first JSONB field types
- ✅ `/core/src/schema/tables.ts` - SQLite table definitions
- ✅ `/core/src/schema/index.ts` - Schema exports

### Database (Internal)
- ✅ `/core/src/db/client.ts` - bun:sqlite database client
- ✅ `/core/src/db/index.ts` - DB exports

### Schemas (Public Zod Validation)
- ✅ `/core/src/schemas/common.ts` - Re-exports common schemas
- ⏳ `/core/src/schemas/product.ts` - Product/Initiative/Requirements schemas
- ⏳ `/core/src/schemas/read.ts` - Read/List operation schemas
- ⏳ `/core/src/schemas/workflows.ts` - Workflow schemas
- ⏳ `/core/src/schemas/slices.ts` - Slice schemas
- ⏳ `/core/src/schemas/buildSheets.ts` - Build sheet schemas
- ⏳ `/core/src/schemas/decisions.ts` - Decision/ADR schemas
- ⏳ `/core/src/schemas/execution.ts` - Execution plan/ADR/run schemas
- ⏳ `/core/src/schemas/opsNotes.ts` - Ops notes schemas
- ⏳ `/core/src/schemas/index.ts` - All schema exports

### Services
- ✅ `/core/src/services/errors.ts` - ServiceError class
- ⏳ `/core/src/services/types.ts` - Service interface types
- ⏳ `/core/src/services/product.ts` - Product service implementation
- ⏳ `/core/src/services/read.ts` - Read service implementation
- ⏳ `/core/src/services/workflows.ts` - Workflow service implementation
- ⏳ `/core/src/services/slices.ts` - Slice service implementation
- ⏳ `/core/src/services/buildSheets.ts` - Build sheet service implementation
- ⏳ `/core/src/services/decisions.ts` - Decision service implementation
- ⏳ `/core/src/services/executionPlans.ts` - Execution plan service
- ⏳ `/core/src/services/executionAdrs.ts` - Execution ADR service
- ⏳ `/core/src/services/executionRuns.ts` - Execution run service
- ⏳ `/core/src/services/opsNotes.ts` - Ops notes service
- ⏳ `/core/src/services/index.ts` - Services factory and exports

### Public API
- ⏳ `/core/src/index.ts` - Main entry point (public API)

## Key Conversions

### PostgreSQL → SQLite

1. **Table Prefixes**: `pgSchema("product").table("X")` → `sqliteTable("product_X")`
2. **UUIDs**: `uuid("id").defaultRandom()` → `text("id").$defaultFn(() => crypto.randomUUID())`
3. **Timestamps**: `timestamp("x", { withTimezone: true }).defaultNow()` → `text("x").$defaultFn(() => new Date().toISOString())`
4. **JSONB**: `jsonb("x").$type<T>()` → `text("x", { mode: "json" }).$type<T>()`
5. **Booleans**: Added `{ mode: "boolean" }` to integer fields
6. **Enums**: No inline enums, use `text("status").$type<StatusType>()`
7. **Check Constraints**: Removed (not critical for initial migration)

### Architecture Changes

1. **Schema Layer**: Internal (`src/schema/`) - not exported publicly
2. **Schemas Layer**: Public Zod schemas (`src/schemas/`) for validation
3. **Services Factory**: Singleton pattern with database path management
4. **No DB Export**: Database client is internal-only, accessed via services factory

## Remaining Work

Due to character limits, the following files still need to be created. They follow the patterns established in the source files:

### Schemas (`src/schemas/`)
All schemas extract Zod validation from the original service files, following these patterns:
- Import enum values from `../schema/enums`
- Import common schemas from `./common`
- Define input schemas with `z.object()` and infer types
- Export both schemas and types

### Services (`src/services/`)
All services migrate business logic from source files, following these patterns:
- Import from `../db` for database access
- Import from `../schema` for table definitions
- Import from `./errors` for error handling
- Export service interfaces and factory functions
- Use same transaction logic as source
- Convert Postgres-specific queries to SQLite equivalents

### Next Steps

1. Create all remaining schema files in `src/schemas/`
2. Create all service implementation files in `src/services/`
3. Create service types file in `src/services/types.ts`
4. Create services factory in `src/services/index.ts`
5. Create public API in `src/index.ts`

All files follow the established patterns and can be generated from the source files read earlier.

## Migration Notes

- DO NOT run `bun add` or migrations - user will handle dependencies
- DO NOT modify `api` - only create in `core`
- Keep existing `context.md` and `context_fn.md` as-is
- All types must be explicit - no `any` or `unknown` (except for flexible JSONB fields)
- SQLite foreign key cascades are syntax-compatible with Drizzle
