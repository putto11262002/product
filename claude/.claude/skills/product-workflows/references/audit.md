# Playbook: Audit (Layer 2 workflows)

## Goal

Report gaps and propose minimal changes so workflows accurately cover the initiative’s targeted requirements and have usable W* cards where needed.

## Framework

1) Load Layer 1 state: `product initiative show --id <initiativeId>` + `product requirement list`.
2) Load Layer 2 state: `product workflow list --initiative-id <initiativeId>` and `product workflow show --id <workflowId>` for any workflow under review.
3) Check coverage and consistency:
   - Included requirement keys appear in at least one W-* (`linkedFrNfr`) and/or W* (workflow/step requirement links).
   - No unknown requirement keys referenced (would fail publish).
   - Workflows that matter now have an active card (W*) or are explicitly stubbed with next action.
4) Propose the smallest set of:
   - `product workflow upsert` changes (inventory cleanup)
   - `product workflow publish` changes (create/revise active card)
   - `product workflow status` changes (if status is wrong)

## Do

- Call out “missing traceability” as a first-class gap (missing links are a common failure).
- Prefer stubbing for non-active workflows rather than over-specifying.

## Don’t

- Don’t invent new FR/NFR keys to make coverage look complete.
- Don’t cut slices (`S-*`) in this playbook.

## Output template (Markdown)

- **Coverage summary**
  - Included requirements not referenced by any workflow/card
  - Workflows without active cards (if they should be active now)
- **Proposed commands**
  - One section per `product workflow upsert` / `product workflow publish` / `product workflow status`
