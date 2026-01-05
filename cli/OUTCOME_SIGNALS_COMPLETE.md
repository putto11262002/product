# CLI Outcome Signals - Complete Implementation

## Summary

The Product CLI now **fully supports** outcome `successSignals` and `guardrailSignals` with:
- ✅ Complete TypeScript type definitions
- ✅ Comprehensive inline documentation (`--help`)
- ✅ Rich display in `initiative show` command
- ✅ Example files and quick reference guides

## Files Modified

### 1. cli/src/commands/outcome/set.ts
- **Updated type definition** (lines 10-35): Added `successSignals` and `guardrailSignals` with full type safety
- **Updated documentation** (lines 44-67): Enhanced `--file` help with signal examples and type reference

### 2. cli/src/commands/initiative/show.ts
- **Updated display logic** (lines 157-204): Replaced simple table with rich formatted output showing:
  - Outcome key and title as section header
  - Description text
  - Success signals with type labels
  - Guardrail signals with type labels

## Files Created

### 1. cli/examples/outcomes-example.json
Comprehensive example with:
- 2 complete outcomes
- All 5 signal types demonstrated
- Real-world patterns (engagement, adoption)
- Rich signal objects with queries and links

### 2. cli/examples/outcomes-quickstart.json
Quick reference guide with:
- Minimal examples (string-only signals)
- Advanced examples (rich signal objects)
- Signal types reference table
- Common patterns library
- Usage tips

### 3. cli/examples/README.md
Documentation for examples directory with:
- Usage instructions
- Signal format explanation
- Best practices

### 4. cli/examples/outcome-display-preview.md
Visual preview of how outcomes display in the CLI

### 5. cli/CLI_SIGNALS_UPDATE.md
Implementation details and migration guide

## Verification

### TypeScript Compilation
```bash
cd cli && bun run type-check
# ✅ No errors
```

### Help Output
```bash
bun run dev outcome set --help
# ✅ Shows complete schema with signal fields
```

## Usage Examples

### Set Outcomes with Signals
```bash
product outcome set \
  --initiative-id <uuid> \
  --file examples/outcomes-example.json
```

### View Outcomes with Signals
```bash
product initiative show --id <uuid>

# Output now includes:
## Outcomes (2)

### O-1: Increase user engagement
Drive measurable increases in active user participation...

**Success Signals:**
  - 50+ new user signups per week
  - [metric] Weekly Active Users: Count of unique users...
  - [dashboard] Growth Dashboard: Real-time metrics...

**Guardrail Signals:**
  - Churn rate stays below 10%
  - [metric] 7-day churn rate: Percentage of users...
```

## Signal Format

### Simple String Signal
```json
{
  "successSignals": ["50+ weekly signups"]
}
```

### Rich Object Signal
```json
{
  "successSignals": [
    {
      "type": "metric",
      "name": "Weekly Active Users",
      "description": "Count of unique users with at least one session per week",
      "query": "SELECT COUNT(DISTINCT user_id) FROM sessions WHERE created_at >= NOW() - INTERVAL '7 days'"
    },
    {
      "type": "dashboard",
      "name": "Growth Dashboard",
      "link": "https://metrics.example.com/growth"
    }
  ]
}
```

## Signal Types

| Type | Use Case | Fields |
|------|----------|--------|
| `metric` | Quantitative measurements | `name`, `description`, `query` |
| `event` | Discrete occurrences | `name`, `description` |
| `log` | Log-based tracking | `name`, `query` |
| `dashboard` | External monitoring | `name`, `link`, `description` |
| `note` | Qualitative checks | `name`, `description` |

## Display Format

Signals are displayed in this priority order:
1. **String**: Direct display
   ```
   - 50+ weekly signups
   ```

2. **Object with description/query/link**:
   ```
   - [type] name: description
   - [type] name: query
   - [type] name: link
   ```

3. **Object without detail**:
   ```
   - [type] name
   ```

## Benefits

1. **Type Safety**: TypeScript validates signal structure at compile time
2. **Discoverability**: Users can see signal features via `--help`
3. **Visibility**: `initiative show` displays all signal information
4. **Production-Provable**: Every outcome has observable, measurable signals
5. **Alignment**: CLI now fully matches database schema and API capabilities

## Migration Notes

For outcomes with signals currently in description field:

1. **Extract** signal information from description text
2. **Restructure** into `successSignals` and `guardrailSignals` arrays
3. **Clean up** description to contain only core outcome statement
4. **Re-import** using `product outcome set --file`

Example transformation:

**Before:**
```json
{
  "key": "O-1",
  "title": "Increase signups",
  "description": "Success: 50+ signups per week. Guardrails: Churn < 10%."
}
```

**After:**
```json
{
  "key": "O-1",
  "title": "Increase signups",
  "description": "Drive measurable growth in user acquisition",
  "successSignals": ["50+ signups per week"],
  "guardrailSignals": ["Churn < 10%"]
}
```

## Complete Workflow

```bash
# 1. Create outcomes with signals
cat > my-outcomes.json << EOF
[
  {
    "key": "O-1",
    "title": "Increase user engagement",
    "successSignals": [
      "50+ weekly signups",
      {"type": "metric", "name": "Active users", "query": "SELECT COUNT(*)..."}
    ],
    "guardrailSignals": [
      "Churn < 10%"
    ]
  }
]
EOF

# 2. Set outcomes
product outcome set --initiative-id <uuid> --file my-outcomes.json

# 3. View with rich display
product initiative show --id <uuid>
```

## Status

✅ **COMPLETE** - CLI now fully supports outcome signals with type safety, documentation, and display.
