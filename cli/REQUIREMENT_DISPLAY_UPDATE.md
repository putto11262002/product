# Requirement Display Enhancement - Implementation Summary

## Problem

The `product initiative show` command was only displaying requirement **key**, **kind**, and **notes** in a table, but not showing the actual **statement** (the requirement text itself). This made it impossible to understand what each requirement actually specified without looking it up separately.

**Before:**
```
## Targeted Requirements (3)
| Key | Kind | Notes |
|-----|------|-------|
| FR-1 | FR | - |
| FR-2 | FR | Must use OAuth |
```
❌ No requirement text visible

## Solution

### 1. API Update (api/src/services/read.ts)

**Updated Type Definition (lines 187-198):**
```typescript
getInitiativeLayer1(input: GetInitiativeLayer1Input): Promise<{
  initiative: { ... };
  brief: ... | null;
  outcomes: ...[];
  targetedRequirements: Array<{
    key: string;
    kind: string;
    statement: string;        // ✅ ADDED
    disposition: string;
    notes: string | null;
  }>;
} | null>;
```

**Updated Query (lines 381-392):**
```typescript
const targeted = await db
  .select({
    key: requirements.key,
    kind: requirements.kind,
    statement: requirements.statement,  // ✅ ADDED
    disposition: initiativeRequirements.disposition,
    notes: initiativeRequirements.notes,
  })
  .from(initiativeRequirements)
  .innerJoin(requirements, eq(requirements.id, initiativeRequirements.requirementId))
  .where(eq(initiativeRequirements.initiativeId, initiativeRow.id))
  .orderBy(asc(requirements.key));
```

### 2. Core Package Update (core/src/schemas/read.ts)

**Added Output Types (lines 30-79):**
```typescript
// Targeted Requirement (Layer 1 output)
export const TargetedRequirementSchema = z.object({
  key: z.string(),
  kind: z.string(),
  statement: z.string(),        // ✅ ADDED
  disposition: z.string(),
  notes: z.string().nullable(),
});
export type TargetedRequirement = z.infer<typeof TargetedRequirementSchema>;

// Layer 1 Bundle (output type)
export const InitiativeLayer1BundleSchema = z.object({
  initiative: z.object({ ... }),
  brief: z.object({ ... }).nullable(),
  outcomes: z.array(z.object({ ... })),
  targetedRequirements: z.array(TargetedRequirementSchema),
});
export type InitiativeLayer1Bundle = z.infer<typeof InitiativeLayer1BundleSchema>;
```

### 3. CLI Display Update (cli/src/commands/initiative/show.ts)

**Updated Import (lines 1-11):**
```typescript
import {
  GetInitiativeLayer1InputSchema,
  ListInitiativesInputSchema,
  type GetInitiativeLayer1Input,
  type InitiativeLayer1Bundle,  // ✅ ADDED
} from "@sabai/product";
```

**Added Type Assertion (lines 68-70):**
```typescript
const bundle = await services.read.getInitiativeLayer1(
  validationResult.data,
) as InitiativeLayer1Bundle | null;
```

**Updated Display Logic (lines 206-226):**
```typescript
mdHeading(`Targeted Requirements (${bundle.targetedRequirements.length})`);
if (bundle.targetedRequirements.length === 0) {
  console.log("_None._\n");
} else {
  for (const req of bundle.targetedRequirements) {
    console.log(`### ${req.key} [${req.kind}]`);
    console.log(`${req.statement}\n`);  // ✅ Show full requirement text

    const parts = [];
    if (req.disposition) {
      parts.push(`**Disposition:** ${req.disposition}`);
    }
    if (req.notes) {
      parts.push(`**Notes:** ${req.notes}`);
    }
    if (parts.length > 0) {
      console.log(parts.join(" | "));
      console.log("");
    }
  }
}
```

## After

```
## Targeted Requirements (3)

### FR-1 [FR]
The system shall allow users to authenticate using email and password.

**Disposition:** included | **Notes:** Must use bcrypt

### FR-2 [FR]
The system shall support OAuth 2.0 authentication for third-party providers.

**Disposition:** included

### NFR-1 [NFR]
Authentication requests must respond within 500ms at the 95th percentile.

**Disposition:** deferred | **Notes:** Performance optimization for v2
```

✅ Full requirement text visible
✅ Clear formatting with kind as badge
✅ Disposition and notes shown as metadata

## Benefits

1. **Self-Documenting**: Users can see full requirement context without additional lookups
2. **Better UX**: Rich formatting is easier to read than dense tables
3. **Complete Information**: Statement + disposition + notes all visible
4. **Type Safety**: Proper TypeScript types prevent runtime errors
5. **Aligned with Mental Model**: Matches how PMs think about requirements (full text + metadata)

## Files Modified

1. **api/src/services/read.ts**
   - Added `statement` to return type
   - Updated query to select `statement` column

2. **core/src/schemas/read.ts**
   - Added `TargetedRequirementSchema` with statement field
   - Added `InitiativeLayer1BundleSchema` for complete output type
   - Exported types for use in CLI

3. **cli/src/commands/initiative/show.ts**
   - Added `InitiativeLayer1Bundle` import
   - Added type assertion for proper type checking
   - Replaced table display with rich formatted output

## Verification

```bash
# API
cd api && bun run type-check
# ✅ No errors

# Core
cd core && bun run type-check
# ✅ No errors

# CLI
cd cli && bun run type-check
# ✅ No errors
```

## Usage

```bash
# View Layer 1 with full requirement statements
product initiative show --id <uuid>

# Output now includes:
# - Initiative metadata
# - Brief with all fields
# - Outcomes with success/guardrail signals
# - Requirements with full statements (NEW!)
```

## Migration

No migration needed - existing data works immediately. The `statement` field already exists in the database, we just weren't displaying it before.

## Future Enhancements

Potential improvements:
1. Add `--verbose` flag to show `proofHook` and `failureModes` for FRs
2. Add filtering by disposition (included/deferred/out_of_scope)
3. Add requirement count by disposition in heading
4. Show linked requirement keys in workflows/slices
