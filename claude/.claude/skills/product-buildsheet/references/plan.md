# Playbook: Plan (Layer 3 build sheet)

## Goal

Turn a slice contract into an execution-ready build sheet: ordered stories with acceptance criteria, traceability, and categorized tasks (tech placeholders only).

## Inputs

- Slice contract: `product slice show --id <sliceId>` (requirement keys + workflow step ids).
- Optional grounding:
  - `product initiative show --id <initiativeId>` (outcomes/targets)
  - `product workflow show --id <workflowId>` for step titles/failure context

## Framework

1) Ensure build sheet exists (idempotent):
   - `product build-sheet init --slice-id <sliceId>` (run if missing)
2) Draft 2–6 stories:
   - Each story = a user-visible increment within the slice contract.
   - AC should be minimal and checkable (bullets).
   - Link story to:
     - `requirementKeys` (what it satisfies)
     - `workflowStepIds` (what behavior steps it covers)
3) Draft tasks per story:
   - Keep tasks small and categorized.
   - Use placeholders for tech specifics.
4) Propose:
   - `product build-sheet meta --slice-id <sliceId> ...` (optional)
   - `product build-sheet stories --slice-id <sliceId> --file stories.json` (authoritative replace)
5) Run writes and verify via `product build-sheet show --slice-id <sliceId>`.

## Task categories (use these)

`ux`, `contract`, `data`, `backend`, `frontend`, `tests`, `telemetry`, `rollout`

## Do

- Keep stories outcome/behavior oriented.
- Prefer “discovery tasks” when system touchpoints are unknown.

## Don’t

- Don’t choose libraries/infra.
- Don’t create tasks that aren’t anchored to a story.
