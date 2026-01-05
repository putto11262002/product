Prompt template: Raw idea → Layer 1 proposal (draft-only)

Use with the built-in `general-purpose` subagent. This is a read-only input→output function.

## Input

- Raw idea/spec/notes (unstructured).
- Any known constraints (deadline, platform, compliance).

## Task

Produce a Layer 1 proposal that is decision-ready but still human-in-loop.

Rules:
- Do not invent scope: if unclear, ask a question or propose options.
- Use observable language (production-provable); include proof hooks as placeholders when needed.
- Keep requirements stable and atomic; avoid duplicates.

## Output (Markdown)

1) Intake summary (exactly 5 lines):
   - roles
   - problem statement
   - why now
   - constraints
   - success definition

2) Blocking questions (3–7):
   - Prefer multiple-choice options.

3) Draft Layer 1 artifacts:
   - Brief: problem, roles, scope_in, scope_out, constraints, dependencies, risks
   - Outcomes: 2–5 `O-*` with success signals + guardrail signals
   - Requirements: a small set of `FR-*`/`NFR-*` with proof hooks
   - Initiative targeting: include/defer/out_of_scope recommendation per requirement
