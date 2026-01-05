# Playbook: Audit (Layer 3 build sheet)

## Goal

Check whether a slice build sheet is complete, coherent, and traceable to the slice contract without depending on implementation details.

## Framework

1) Read slice + build sheet:
   - `product slice show --id <sliceId>`
   - `product build-sheet show --slice-id <sliceId>`
2) Check coverage:
   - Slice included requirement keys appear in at least one story’s `requirementKeys` (or are explicitly deferred with a note in meta/risk).
   - Slice workflow step ids appear in at least one story’s `workflowStepIds` (or the build sheet states why step anchoring is missing).
3) Check story quality:
   - Titles are user/outcome oriented.
   - AC is checkable (simple bullets).
   - Tasks are categorized and not “one giant task”.
4) Output a minimal remediation plan using `product build-sheet meta` and/or `product build-sheet stories`.

## Do

- Prefer tightening traceability and AC before adding more tasks.
- Keep tech as placeholders (“follow repo conventions”).

## Don’t

- Don’t introduce architecture/infra decisions here; flag ADR (placeholder).
