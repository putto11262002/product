# Project Bindings (Repo-Specific Rules)

This folder is the repo-specific bridge that maps:

- Tech Image (high-level governance) and
- Playbooks (project-independent patterns)

into “how we do it in this repo”.

Put detailed conventions here: file locations, wiring, patterns, snippets, and “do/don’t” rules tied to the actual codebase.

## Scope

- What libraries/frameworks this repo uses for each surface (API/UI/data).
- Where things live in the repo (paths, entrypoints, module boundaries).
- Repo-specific contracts (error shape, pagination shape, logging conventions).

## Non-goals

- Don’t repeat Tech Image governance (point to `.claude/tech-image/**`).
- Don’t re-teach project-independent patterns (point to `.claude/playbook/**`).

## Maintenance rules

- Prefer small, incremental updates driven by real work:
  - execution ADR decisions (“we chose X”)
  - execution run logs (“what actually happened here”)
- Keep examples minimal and correct; remove stale patterns quickly.

Suggested files:
- `api.md`
- `ui.md`
- `data.md`
- `testing.md`
- `observability.md`
- `security.md`
