# Playbook: Cut (create/update slice cards)

## Goal

Create or refine S-* slice cards as vertical shipping contracts, without yet expanding into Layer 3 build sheets.

## Framework

1) Confirm Layer 1 targeting exists:
   - `product initiative show --id <initiativeId>`
2) Decide slice boundaries:
   - Each slice should be demoable and minimize cross-team dependencies.
   - Prefer 1–3 slices for an initiative window; split only when needed.
3) For each slice, draft:
   - `demo` (what we can show)
   - `exclusions` (explicit non-goals)
   - `dod` (definition of done, observable)
   - optional: `maturityTag` (if used)
4) Propose `product slice upsert ...` for each slice.

## Do

- Keep slice prose outcome/behavior oriented (“what we ship”), not architecture.
- Leave inclusions for the Include playbook if you don’t have step ids yet.

## Don’t

- Don’t overfit to implementation components.
- Don’t assume workflow step ids exist; if they don’t, propose publishing the needed W* card first.
