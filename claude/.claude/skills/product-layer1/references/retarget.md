# Playbook: Retarget (initiative targeting)

## Goal

Adjust which requirements are included/deferred/out_of_scope for a single initiative.

## Framework

1) Confirm initiative scope (brief + outcomes).
2) Confirm stable requirement registry (existence of keys).
3) Produce the replacement **included** set (requirements not included are simply not targeted).

## Do

- Use `product requirement target` as a replace-set operation (pass the complete `--include ...` list).
- Keep any “deferred/out_of_scope rationale” in the brief scope/risk framing (until targeting dispositions exist again).

## Don’t

- Don’t edit requirement statements unless asked (that’s “Revise”).
- Don’t invent new requirements to justify scope; propose additions explicitly.

## Output template (Markdown)

- **Targeting changes** (included vs not targeted)
- **Proposed `product requirement target` command(s)**
