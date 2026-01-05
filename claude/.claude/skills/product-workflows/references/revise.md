# Playbook: Revise (publish a new W* version)

## Goal

Improve an existing active workflow card by publishing a new version: clarify steps, add missing requirement links, and tighten failure behaviors.

## Framework

1) Load the current workflow + active card:
   - `product workflow show --id <workflowId>`
2) Identify deltas:
   - Missing or incorrect requirement links
   - Step ordering, missing steps, unclear titles/descriptions
   - Missing failure behaviors
3) Publish a new version:
   - Use `product workflow publish` (it versions and makes the new one active).
4) Verify:
   - `product workflow show --id <workflowId>` reflects the new active version.

## Do

- Treat requirement linking as a first-class edit (traceability is the point).
- Keep edits minimal and focused on behavioral accuracy.

## Don’t

- Don’t change workflow key/name to “encode” versioning. Versioning is in the card.
- Don’t silently broaden scope beyond the initiative’s targeted requirements without calling it out.

## Output template (Markdown)

- **Current vs proposed deltas** (bullet list)
- **Proposed `product workflow publish` command** (and optional `steps.json` if needed)
