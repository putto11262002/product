# Requirement List Display Fix - Full Statements

## Problem

The `product requirement list` command was truncating requirement statements to 50 characters and adding "...", making it impossible to read the full requirement text.

**Before:**
```
## Requirements (3)
| ID | Key | Kind | Statement |
|----|-----|------|-----------|
| uuid | FR-1 | FR | The system shall allow users to auth... |
| uuid | FR-2 | FR | The system shall support OAuth 2.0... |
| uuid | NFR-1 | NFR | Authentication requests must respo... |
```
❌ Statements cut off at 50 characters

## Solution

**File:** `cli/src/commands/requirement/list.ts`

**Changed from table truncation (lines 35-44):**
```typescript
mdTable(
  ["ID", "Key", "Kind", "Statement"],
  requirements.map((r) => [
    r.id,
    r.key,
    r.kind,
    r.statement.length > 50 ? r.statement.substring(0, 47) + "..." : r.statement,  // ❌ Truncated
  ])
);
```

**To rich display (lines 35-50):**
```typescript
mdHeading(`Requirements (${requirements.length})`);
if (requirements.length === 0) {
  console.log("_None._\n");
} else {
  for (const req of requirements) {
    console.log(`### ${req.key} [${req.kind}]`);
    console.log(`${req.statement}\n`);  // ✅ Full text

    if (req.deprecatedAt) {
      const dateStr = req.deprecatedAt instanceof Date
        ? req.deprecatedAt.toISOString()
        : String(req.deprecatedAt);
      console.log(`**Deprecated:** ${dateStr}\n`);
    }
  }
}
```

## After

```
## Requirements (3)

### FR-1 [FR]
The system shall allow users to authenticate using email and password.

### FR-2 [FR]
The system shall support OAuth 2.0 authentication for third-party providers including Google, GitHub, and Microsoft.

### NFR-1 [NFR]
Authentication requests must respond within 500ms at the 95th percentile under normal load conditions.

**Deprecated:** 2024-01-15T00:00:00.000Z
```

✅ Full requirement statements visible
✅ Kind shown as badge
✅ Deprecated status with date (if applicable)
✅ Matches display style used in `initiative show`

## Benefits

1. **Readability**: Full statements are now visible without truncation
2. **Consistency**: Same rich display format as `initiative show` command
3. **Information**: Shows deprecated status when present
4. **No Table Limitations**: Text wraps naturally instead of being cut off

## Usage

```bash
# List all requirements with full statements
product requirement list --product-id <uuid>

# Output shows complete requirement text:
## Requirements (N)

### FR-1 [FR]
<full requirement text>
```

## Files Modified

- `cli/src/commands/requirement/list.ts` - Replaced table with rich display format

## Verification

```bash
cd cli && bun run type-check
# ✅ No errors
```

## Note

This change aligns with the requirement display in `initiative show`, providing a consistent experience across the CLI.
