# Playbook: Meta (Layer 3 build sheet)

## Goal

Maintain slice execution context as lightweight meta: decisions and risks.

## Framework

1) Read slice + build sheet (ensure it exists):
   - `product slice show --id <sliceId>`
   - `product build-sheet init --slice-id <sliceId>` (run if missing)
2) Draft:
   - `decisionBullets`: product/delivery decisions that constrain execution (flag/ramp, scope cuts, sequencing).
   - `risks`: what can go wrong; what we’ll watch for (still not “tech design”).
3) Run `product build-sheet meta --slice-id <sliceId> ...`.

## Do

- Keep bullets short and checkable.
- Capture “why” for scope tradeoffs.

## Don’t

- Don’t paste long design docs into meta.
