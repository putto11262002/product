Prompt template: Slice → build sheet (draft-only; tech placeholders allowed)

Use with the built-in `general-purpose` subagent. This is a read-only input→output function.

## Input

- Slice contract (`S-*`): included requirement keys + included workflow step ids + exclusions + demo/DoD.
- Relevant active workflow card excerpts for the included step ids.

## Task

Expand the slice contract into a build sheet proposal:
- stories with acceptance criteria
- categorized tasks per story
- traceability links back to requirement keys and workflow step ids

Rules:
- Tech placeholders are allowed (e.g. “send email”, “persist document”, “API contract TBD”).
- Do not assume repo-specific implementation choices (frameworks, file paths, exact API routes).

## Output (Markdown)

1) Build sheet meta:
   - decisions (bullets)
   - risks (bullets)

2) Stories (ordered):
   - title
   - acceptance criteria (clear and testable)
   - links: requirement keys + workflow step ids
   - tasks grouped by category (data/backend/frontend/tests/telemetry/rollout/docs)
