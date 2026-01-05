# Playbook: Publish (create a W* active workflow card)

## Goal

Publish a usable “active workflow card” (W*) for a selected W-* workflow: step-by-step flow, requirement links, and failure behaviors.

## Framework

1) Confirm the workflow exists:
   - `product workflow list --initiative-id <initiativeId>` / `product workflow show --id <workflowId>`
2) Identify the intended scope:
   - Use Layer 1 targeted requirements as the authoritative scope.
3) Draft the card:
   - `workflowRequirementKeys`: requirements spanning the entire workflow.
   - `steps[]`: numbered from 1 with user-visible titles.
   - For each step:
     - minimal description
     - per-step requirement links
     - failure behaviors when relevant
4) Validate requirement keys:
   - All `FR-*`/`NFR-*` keys must exist in the product registry (publish validates this).
5) Propose one `product workflow publish ...` command (using `--step ...` or `--step-file steps.json`).

## Do

- Use failure types consistently:
  - `permission_denied`, `validation_failed`, `conflict`, `unavailable`, `partial_completion`, `other`
- Keep failure behaviors actionable and user-observable (“what the user sees/what we do”).

## Don’t

- Don’t over-design the system; keep card focused on behavior and traceability.
- Don’t reference unknown requirement keys (publish will fail).

## Output template (Markdown)

- **Proposed card summary** (what this workflow covers)
- **Proposed `product workflow publish` command** (and optional `steps.json` if needed)
