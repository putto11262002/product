# Product Docs System (Claude Code)

@.claude/product_docs/reference.md
@.claude/tech-image/index.md

## Operating rules (non-negotiable)

- Use the `product` CLI for product docs DB interactions (flag/file input → Markdown output), unless a command explicitly documents a different input mode (e.g. `product execution-plan draft --plan/--plan-file` is markdown-in).
- Read state before drafting or writing.
- Only write after explicit human confirmation (human-in-loop), then verify via read commands.
- Keep **high-level** repo context in Tech Image; keep **low-level** code conventions in `.claude/rules/**`.
- If a change requires a new primitive/vendor/infra/security model, raise an ADR before implementation planning.

## Context loading strategy (progressive disclosure)

- Always keep memory lean. Only `@.claude/product_docs/reference.md` and `@.claude/tech-image/index.md` are always loaded.
- Deeper “how-to” content must live in **project skills**, loaded only when relevant.

### Skill locations (project-scoped)

- Skills live here (team-shared): `./.claude/skills/<skill-name>/SKILL.md`
- Each skill may include:
  - `assets/` templates (tables, JSON shapes, output skeletons)
  - `references/` longer docs to load only when needed
  - `scripts/` mechanical helpers (optional)

### When to load which skill (triggers)

Load **exactly one** skill at a time (the playbook you are currently executing). If the user asks for multiple playbooks, do the earliest dependency first and stop after proposing the next playbook.

**Primary triggers (explicit)**
- If the user runs `/pm`, follow the PM orchestrator loop and load the stage skill as needed.
- If the user runs `/product-context`, produce a read-only snapshot.

**Secondary triggers (natural language)**
- User mentions “Layer 1”, “brief”, “outcomes”, “requirements”, “targeting” → load `product-layer1`
- User mentions “workflows”, “workflow inventory”, “W-*”, “W*”, “workflow card”, “steps”, “failure paths” → load `product-workflows`
- User mentions “slice card”, “S-*”, “cut slices”, “inclusions” → load `product-slices`
- User mentions “build sheet”, “stories”, “tasks backlog” → load `product-buildsheet`
- User mentions “context snapshot”, “where are we”, “current state” → run `/product-context` (read-only snapshot)

### Legacy commands

Legacy per-layer and execution-plane slash commands are archived under `./.claude/_commands/` and are not part of the primary UX anymore.

## Local project context (repo defaults)

- If `.product.json` exists, prefer it as the default source for `{ productId, initiativeId, sliceId }` when running `product` CLI commands.
- Prefer repo defaults over environment variables; avoid accidental cross-project `DATABASE_URL`.
