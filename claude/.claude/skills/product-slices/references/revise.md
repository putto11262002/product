# Playbook: Revise (refine slice scope)

## Goal

Refine slice scope and acceptance framing, then update inclusions to match.

## Framework

1) Load slice + current inclusions:
   - `product slice show --id <sliceId>`
2) Update slice prose fields if needed:
   - `demo`, `exclusions`, `dod`, and `maturityTag` (if used).
3) Re-align inclusions:
   - Use `product slice inclusions` after prose changes.
4) Verify with `product slice show --id <sliceId>`.

## Do

- Keep edits small and aligned to the slice’s intended contract.
- Prefer explicit exclusions over implicit “we didn’t do it”.

## Don’t

- Don’t expand into Layer 3 stories/tasks here.
