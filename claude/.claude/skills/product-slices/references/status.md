# Playbook: Status (set slice status)

## Goal

Move a slice through lifecycle states without changing its identity:
`planned → active → shipped → deprecated` (as appropriate).

## Framework

1) Confirm current status:
   - `product slice show --id <sliceId>`
2) Decide next status (based on delivery reality).
3) Propose `product slice status --id <sliceId> --status <planned|active|shipped|deprecated>`.
4) Verify with `product slice show --id <sliceId>`.

## Do

- Use `planned` for queued slices.
- Use `active` for in-flight slices.
- Use `shipped` when delivered (build sheet may exist, but is Layer 3).
- Use `deprecated` when superseded/removed; keep for history.

## Don’t

- Don’t delete slices; prefer `deprecated`.
