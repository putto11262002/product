# Claude Assets Consolidation (Migration Notes)

## Goal

Make repo-root `.claude/**` the single canonical home for:

- slash commands (`.claude/commands/**`)
- skills (`.claude/skills/**`)
- prompts (`.claude/prompts/**`)
- repo knowledge (`.claude/tech-image/**`, `.claude/rules/**`, `.claude/playbook/**`, `.claude/tech-playbooks/**`)

## What was done

- Copied prompt templates from `doc/prompts/**` → `.claude/prompts/**`.
- Copied repo-knowledge folders into `.claude/**`:
  - `tech-image/`, `rules/`, `playbook/`, `tech-playbooks/`
- Copied missing skills/commands into `.claude/**`:
  - skills: `execution-adr-research/`, `tech-image-update/`
  - legacy commands: `adr-research.md`, `exec-continue.md`, `exec-start.md`, `tech-image-update.md`
- Updated references to use `.claude/prompts/**` (instead of `doc/prompts/**`).

## Backwards compatibility

- `doc/prompts/**` is still present for now, but `.claude/prompts/**` is the canonical location.
- `.claude/**` is the canonical location; legacy/sample snapshots are not required.

## Next optional cleanup

- Decide whether to delete or stub `doc/prompts/**` (if you want to enforce a single source of truth).
