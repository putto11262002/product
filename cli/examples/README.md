# Product CLI Examples

This directory contains example JSON files for use with Product CLI commands.

## Outcome Examples

### outcomes-example.json

A comprehensive example showing how to structure outcomes with success signals and guardrail signals.

**Usage:**

```bash
product outcome set --initiative-id <uuid> --file examples/outcomes-example.json
```

**Signal Types:**

- `metric`: Quantitative measurements (queries, counts, averages)
- `event`: Discrete occurrences to track
- `log`: Log-based signals or error tracking
- `dashboard`: Links to external dashboards/monitoring
- `note`: Qualitative observations or manual checks

**Signal Format:**

Signals can be simple strings or rich objects:

```json
{
  "successSignals": [
    "Simple string description",
    {
      "type": "metric",
      "name": "Metric name",
      "description": "Human-readable description",
      "query": "SQL or monitoring query",
      "link": "https://dashboard.example.com"
    }
  ],
  "guardrailSignals": [
    "Warning threshold or condition",
    {
      "type": "log",
      "name": "Error rate",
      "query": "errors_per_minute > 10"
    }
  ]
}
```

**Best Practices:**

1. **Be Specific**: Use concrete, measurable outcomes
2. **Include Both Signals**: Success signals (what you want) + guardrails (what to watch)
3. **Use Appropriate Types**: Match signal types to what you're measuring
4. **Provide Context**: Include descriptions and queries where applicable
5. **Keep It Actionable**: Each signal should be observable and trackable

## More Examples

Additional example files will be added here as the Product CLI evolves.
