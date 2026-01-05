# CLI Outcome Signals Support - Implementation Summary

## Problem

The Product CLI was missing documentation and type support for outcome `successSignals` and `guardrailSignals` fields, even though:
- The database schema supported these fields
- The API validated and stored them correctly
- The conceptual model required them

This led to users storing signal information in the `description` field as unstructured text, which violated the intended data model.

## Changes Made

### 1. Updated CLI Type Definition (cli/src/commands/outcome/set.ts:10-35)

**Before:**
```typescript
type OutcomeInput = {
  key: string;
  title: string;
  description?: string;
  sortOrder?: number;
};
```

**After:**
```typescript
type OutcomeInput = {
  key: string;
  title: string;
  description?: string;
  sortOrder?: number;
  successSignals?: Array<
    | string
    | {
        type?: "metric" | "event" | "log" | "dashboard" | "note";
        name?: string;
        description?: string;
        query?: string;
        link?: string;
      }
  >;
  guardrailSignals?: Array<
    | string
    | {
        type?: "metric" | "event" | "log" | "dashboard" | "note";
        name?: string;
        description?: string;
        query?: string;
        link?: string;
      }
  >;
};
```

**Impact:** TypeScript now validates signal fields at compile time, providing better IDE autocomplete and type checking.

### 2. Updated CLI Command Documentation (cli/src/commands/outcome/set.ts:44-67)

**Before:**
```typescript
description: `JSON file with outcomes array. Schema:
[
  {
    "key": "O-1",        // required
    "title": "...",      // required
    "description": "...", // optional
    "sortOrder": 1       // optional
  }
]`
```

**After:**
```typescript
description: `JSON file with outcomes array. Schema:
[
  {
    "key": "O-1",              // required
    "title": "...",            // required
    "description": "...",      // optional
    "sortOrder": 1,            // optional
    "successSignals": [        // optional
      "Simple string signal",
      { "type": "metric", "name": "Weekly signups", "description": "..." },
      { "type": "dashboard", "link": "https://..." }
    ],
    "guardrailSignals": [      // optional
      "Churn rate < 10%",
      { "type": "metric", "name": "Error rate", "query": "rate < 0.01" }
    ]
  }
]

Signal types: metric, event, log, dashboard, note`
```

**Impact:** Users can now see the complete schema including signal fields when running `product outcome set --help`.

### 3. Created Example Files

#### cli/examples/outcomes-example.json
- Comprehensive example with 2 outcomes
- Shows all signal types (metric, event, log, dashboard, note)
- Includes real-world patterns for user engagement and feature adoption

#### cli/examples/outcomes-quickstart.json
- Quick reference guide with minimal and advanced examples
- Signal types reference table
- Common patterns (business metrics, user behavior, system health)
- Usage tips and best practices

#### cli/examples/README.md
- Overview of examples directory
- Usage instructions
- Best practices for outcome signals
- Signal format documentation

## Verification

### Type Checking
```bash
cd cli && bun run type-check
# Result: ✓ No errors
```

### Help Output
```bash
bun run src/cli.ts outcome set --help
# Result: ✓ Shows complete schema with signal fields
```

## Usage

### Before (Workaround)
```json
[{
  "key": "O-1",
  "title": "Increase signups",
  "description": "Success: 50+ signups per week. Guardrails: Churn < 10%."
}]
```
❌ Signals buried in unstructured text

### After (Correct)
```json
[{
  "key": "O-1",
  "title": "Increase signups",
  "description": "Drive measurable growth in user acquisition",
  "successSignals": [
    "50+ weekly signups",
    { "type": "metric", "name": "Weekly signups", "query": "SELECT COUNT(*)..." }
  ],
  "guardrailSignals": [
    "Churn < 10%",
    { "type": "metric", "name": "Churn rate", "query": "churn_rate < 0.1" }
  ]
}]
```
✅ Structured, queryable, observable signals

## Signal Types

| Type | Purpose | Example Fields |
|------|---------|----------------|
| `metric` | Quantitative measurements | `query`, `name`, `description` |
| `event` | Discrete occurrences | `name`, `description` |
| `log` | Log-based tracking | `query`, `name` |
| `dashboard` | External monitoring links | `link`, `name`, `description` |
| `note` | Qualitative observations | `name`, `description` |

## Benefits

1. **Aligned Data Model**: CLI now fully reflects the database schema and API capabilities
2. **Better Developer Experience**: TypeScript types provide autocomplete and validation
3. **Clear Documentation**: Users can discover signal features via `--help`
4. **Observable Outcomes**: Signals are now structured for tracking and automation
5. **Production-Provable**: Every signal can be measured or monitored

## Migration Path

For existing outcomes with signals in the description field:

1. Export current outcomes
2. Parse description field to extract signal information
3. Migrate to structured `successSignals` and `guardrailSignals` arrays
4. Re-import via `product outcome set --file`

## Files Modified

- `cli/src/commands/outcome/set.ts` - Updated type definition and documentation

## Files Created

- `cli/examples/outcomes-example.json` - Comprehensive example
- `cli/examples/outcomes-quickstart.json` - Quick reference guide
- `cli/examples/README.md` - Examples documentation

## Testing

Run the CLI help to verify:
```bash
cd cli
bun run dev outcome set --help
```

Try the example file:
```bash
bun run dev outcome set --initiative-id <uuid> --file examples/outcomes-example.json
```
