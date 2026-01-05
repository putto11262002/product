# Playbook: Populate (0 → Layer 1)

## Goal

Turn messy specs into Layer 1 artifacts: brief, outcomes, stable requirements, and initiative targeting.

## Framework

1) **Extract intent** (brief)
   - problem statement, roles, scope in/out, constraints, dependencies, risks/blockers
2) **Extract measurables** (outcomes)
   - O-* outcomes with success + guardrail signals (placeholders allowed)
3) **Extract stable truths** (requirements)
   - Convert statements into atomic FR/NFR entries
   - Add proof hooks (real or placeholder)
   - Add FR failure behavior (at least one)
4) **Target the initiative**
   - Decide which requirements are included (not targeted = excluded for now)
   - Keep targeting aligned to scope and active window

## Do

- Keep requirements stable and reusable across initiatives.
- Prefer “replace sets” operations for outcomes/targeting.
- Use placeholders explicitly if signals aren’t defined yet.

## Don’t

- Don’t write workflow steps, slice plans, tasks, or runbooks here.
- Don’t bake design decisions into requirements; use ADRs when needed.

## Output template (Markdown)

- **Proposed brief**
- **Proposed outcomes (O-*)**
- **Proposed requirements (FR/NFR)**
- **Proposed targeting**
- **Proposed `product ...` commands** (and required files) for:
  - `product initiative init` (if needed)
  - `product outcome set --file outcomes.json`
  - `product requirement create` (auto-generates keys like `FR-1`, `NFR-1`) or `product requirement upsert` (explicit key)
  - `product requirement target` (include list)
