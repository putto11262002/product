# Playbook: Revise (Layer 1)

## Goal

Improve correctness and measurability of existing Layer 1 without changing scope unless requested.

## Framework

1) **Normalize**: consistent wording, remove duplicates, keep stable keys.
2) **Split bundles**: one requirement = one behavior/invariant.
3) **Make measurable**: add/clarify proof hooks; ensure outcomes have signals.
4) **Tighten failure behavior (FR)**: add/clarify at least one failure mode/behavior.
5) **Respect boundaries**: keep design out of Layer 1; ADR for semantic choices.

## Do

- Keep edits minimal and explicit (“what changed and why”).
- Deprecate instead of repurposing keys when meaning changes.
- Preserve initiative targeting unless asked.

## Don’t

- Don’t silently change semantics.
- Don’t change keys or renumber.
- Don’t add large new scope without confirming.

## Output template (Markdown)

- **Before/after summary** (brief bullets, not full diff)
- **Commands to run** (`product ...` commands; include any required JSON/Markdown files)
- **Open decisions** (ADR suggestions if needed)
