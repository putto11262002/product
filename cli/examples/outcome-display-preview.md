# Outcome Display Preview

## Example Output

When running `product initiative show --id <uuid>`, outcomes with signals will now display like this:

## Outcomes (2)

### O-1: Increase user engagement
Drive measurable increases in active user participation and retention

**Success Signals:**
  - 50+ new user signups per week
  - [metric] Weekly Active Users (WAU): Count of unique users with at least one session per week
  - [metric] Session duration: Average time spent per session
  - [dashboard] Growth Dashboard: Real-time user acquisition and engagement metrics

**Guardrail Signals:**
  - Churn rate stays below 10%
  - [metric] 7-day churn rate: Percentage of users who don't return after 7 days
  - [log] Error rate alerts: Application errors exceeding threshold
  - [event] Support ticket spike: Unusual increase in user-reported issues

### O-2: Improve feature adoption
Increase usage of core product features among new users

**Success Signals:**
  - 60% of new users complete onboarding flow
  - [metric] Feature adoption rate: Percentage of users who use each core feature at least once
  - [event] Onboarding completion: User successfully completes all onboarding steps

**Guardrail Signals:**
  - Time-to-first-value remains under 5 minutes
  - [metric] Average time to first action: Time from signup to first meaningful user action
  - [note] User feedback sentiment: Monitor sentiment in onboarding feedback surveys

## Display Features

1. **Rich Formatting**: Each outcome shows as a section header with key and title
2. **Description**: Core outcome description displayed prominently
3. **Signal Grouping**: Success and guardrail signals are clearly separated
4. **Type Labels**: Structured signals show their type (metric, event, log, dashboard, note)
5. **Signal Details**: Name, description, query, or link shown for each signal
6. **Simple Signals**: String signals displayed as-is for quick scanning

## Before vs After

### Before (Table View)
```
## Outcomes (2)
| ID | Key | Title |
|----|-----|-------|
| uuid | O-1 | Increase user engagement |
| uuid | O-2 | Improve feature adoption |
```
❌ No signal information visible

### After (Rich View)
```
## Outcomes (2)

### O-1: Increase user engagement
Drive measurable increases in active user participation...

**Success Signals:**
  - 50+ new user signups per week
  - [metric] Weekly Active Users...

**Guardrail Signals:**
  - Churn rate stays below 10%
  ...
```
✅ Full signal visibility with structured details
