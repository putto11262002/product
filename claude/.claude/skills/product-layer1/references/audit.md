# Playbook: Audit (Layer 1)

## Goal

Assess Layer 1 completeness and consistency without writing. Produce a minimal remediation plan (as `product ...` CLI commands).

## Do

- Start from state:
  - `product initiative show --id <initiativeId>` (brief/outcomes/targeting)
  - `product requirement list` (registry)
- Report gaps as a checklist:
  - missing/empty brief fields (problem/roles/scope)
  - outcomes missing success/guardrail signals
  - targeted requirement keys that don’t exist in registry
  - requirements missing proof hook (or only placeholders when real signals should exist)
  - bundled/ambiguous statements (needs splitting)
  - NFRs missing quantification or incorrectly carrying failure modes
- Output *minimal* proposed commands to fix (don’t batch huge changes unless asked).

## Don’t

- Don’t rewrite everything “for style”.
- Don’t invent new requirements to patch gaps; propose additions explicitly and tie them to the brief/outcomes.
- Don’t run write commands without explicit human confirmation.

## Output template (Markdown)

- **Findings**
  - Bullet list grouped by: Brief / Outcomes / Requirements / Targeting
- **Proposed fixes**
  - List exact `product ...` commands to run (smallest set), including any required JSON/Markdown files
- **Next step**
  - Recommend the next pipeline command (e.g. `/map:w …`) only after Layer 1 is coherent
