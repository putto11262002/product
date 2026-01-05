# Conventions (high-level pointers)

Keep this file **high-level**. Link to `.claude/rules/**` for detailed code conventions.

## Relationship to other tech docs

- Tech Image (this file) = “what + governance” pointers.
- Playbooks (`.claude/playbook/**`) = project-independent “how”.
- Project Bindings (`.claude/rules/**`) = repo-specific “how it’s wired here”.

## API

- **Style:** REST-ish | RPC | GraphQL | other
- **Validation:** zod | other (see `.claude/rules/api.md`)
- **Error shape:** (see `.claude/rules/api.md`)
- **Pagination:** (see `.claude/rules/api.md`)
- **Auth pattern:** (see `.claude/rules/security.md`)

## UI

- **UI primitives:** shadcn/ui | other (see `.claude/rules/ui.md`)
- **Forms:** (see `.claude/rules/ui.md`)

## Data

- **DB + migrations:** (see `.claude/rules/data.md`)
