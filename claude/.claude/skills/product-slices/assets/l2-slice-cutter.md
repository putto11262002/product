Prompt template: Workflows → slice options (draft-only)

Use with the built-in `general-purpose` subagent. This is a read-only input→output function.

## Input

- Active workflow cards (`W*`) for the active window.
- Initiative targeting (included requirements).

## Task

Propose 2–4 vertical slices (`S-*`) that are independently shippable and small enough for fast iteration.

Rules:
- Each slice must list included requirement keys and included workflow step ids.
- Each slice must have explicit exclusions and a demo/DoD.
- Prefer slices that maximize learning and minimize irreversible commitment.

## Output (Markdown)

For each slice option:
- `S-*` key + title
- Goal / user value
- Included requirement keys
- Included workflow step ids
- Exclusions (explicit)
- Demo / DoD
- Risks / dependencies
