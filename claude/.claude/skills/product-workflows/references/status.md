# Playbook: Status (set workflow status)

## Goal

Move a W-* inventory item through lifecycle states without changing its identity:
`stub → active → shipped → deprecated` (as appropriate).

## Framework

1) Confirm current status:
   - `product workflow show --id <workflowId>`
2) Decide the next status (based on initiative scope and what’s shipped).
3) Propose `product workflow status --id <workflowId> --status <stub|active|shipped|deprecated>`.
4) Verify with `product workflow show --id <workflowId>`.

## Do

- Use `stub` when it’s a coverage placeholder.
- Use `active` when the workflow is in the current delivery window (and should have an active card).
- Use `shipped` when the workflow is delivered for this initiative (card still useful as record).
- Use `deprecated` when the workflow is superseded/removed; keep it for history.

## Don’t

- Don’t delete workflows; prefer `deprecated`.
- Don’t set `active` without either an existing active card or an explicit next action to publish one.

## Output template (Markdown)

- **Proposed `product workflow status` command**
