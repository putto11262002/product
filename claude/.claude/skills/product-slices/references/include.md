# Playbook: Include (set slice inclusions)

## Goal

Atomically replace a slice’s inclusion sets:
- requirement keys (FR/NFR)
- workflow step ids (from W* cards)

## Framework

1) Load the slice:
   - `product slice show --id <sliceId>`
2) Discover valid step ids:
   - `product workflow show --id <workflowId>` for relevant workflows; copy step ids from output.
3) Choose inclusions:
   - `requirementKeys`: minimal set needed for the slice contract.
   - `workflowStepIds`: anchor the shipped behavior across workflows.
4) Propose `product slice inclusions --id <sliceId> ...`.
5) Verify with `product slice show --id <sliceId>`.

## Do

- Keep inclusions minimal but sufficient for a coherent demo.
- Call out any requirements that remain “uncovered” by step ids (or vice versa) and why.

## Don’t

- Don’t include unknown requirement keys (service will reject).
- Don’t include step ids from another initiative (service will reject).
