---
description: Read-only initiative context snapshot (Layer 1–4 + ADRs)
argument-hint: "<initiativeId|initiativeKey> [workflows=3] [slices=3]"
allowed-tools: Bash, Read, Grep, Glob, Edit
---

Task: $ARGUMENTS

## Workflow (deterministic, read-only)

1) Parse `$ARGUMENTS`:
   - Resolve `initiativeId` from a uuid or initiative key (ask if ambiguous).
   - Optional limits: `workflows=N` (default 3), `slices=N` (default 3).
2) Read Layer 1 + requirement registry:
   - `product initiative show --id <initiativeId>` (or `--key <initiativeKey>` if `.product.json` is set)
   - `product requirement list` (uses `.product.json` `productId`, or pass `--product-id <productId>`)
3) Read Layer 2:
   - `product workflow list --initiative-id <initiativeId>`
   - `product workflow show --id <workflowId>` for up to `workflows=N` workflows (prefer `status=active` first)
   - `product slice list --initiative-id <initiativeId>`
   - `product slice show --id <sliceId>` for up to `slices=N` slices (prefer `status=active` first)
4) Read decisions + ops:
   - `product adr list` (product-wide; uses `.product.json` `productId`, or pass `--product-id <productId>`)
   - `product ops-notes list --initiative-id <initiativeId>`
5) Output Markdown snapshot:
   - IDs: `productId`, `initiativeId`
   - Layer 1: brief status, outcomes count, target counts (included/deferred/out_of_scope)
   - Workflows: W-* count, which have active cards, which are `active`
   - Slices: S-* count, which have build sheets, inclusion gaps (missing req keys / missing step anchors)
   - ADRs: open vs approved + refs summary
   - Ops notes: most recent notes summary

## Gates

- Read-only: do not run write commands inside this command.
