# Playbook: Scaffold (product + initiative + brief shell)

## Goal

Create the minimum Layer 1 container structure so later steps can populate content.

## Framework

1) Ensure product exists (or propose `product product create`).
2) Create initiative + brief atomically (`product initiative init`) with a minimal brief shell.
3) Stop after scaffolding unless the user also asked to populate.

## Do

- Keep brief values minimal (placeholders allowed).
- Leave outcomes/requirements empty unless explicitly requested.

## Don’t

- Don’t invent detailed requirements/outcomes during scaffolding.
- Don’t proceed into Layer 2 planning.

## Output template (Markdown)

- **Proposed `product product create` command** (if needed)
- **Proposed `product initiative init` command**
