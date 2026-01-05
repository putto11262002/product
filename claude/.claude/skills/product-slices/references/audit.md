# Playbook: Audit (Layer 2 slices)

## Goal

Report whether slices are coherent “ship-vertical” contracts with correct inclusions and traceability back to Layer 1 requirements and workflow steps.

## Framework

1) Read Layer 1 + requirements registry:
   - `product initiative show --id <initiativeId>`, `product requirement list`
2) Read workflows for step ids:
   - `product workflow list --initiative-id <initiativeId>`, `product workflow show --id <workflowId>`
3) Read slices:
   - `product slice list --initiative-id <initiativeId>`, `product slice show --id <sliceId>`
4) Check:
   - Included requirement keys exist and align with initiative targeting.
   - Included workflow step ids belong to this initiative.
   - Slice summaries/DoD/exclusions match what’s included.
   - Gaps are explicit (e.g., requirements without step anchors).
5) Propose minimal deltas (slice card edits and/or inclusion updates).

## Do

- Call out missing traceability as a primary gap (missing requirement keys or missing step anchors).
- Prefer fixing inclusions before rewriting slice prose.

## Don’t

- Don’t cut new slices in this playbook unless the user asks.
- Don’t invent FR/NFR keys to “make it fit”.
