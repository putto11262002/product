# API (Project Bindings)

This file binds the project-independent API playbook to this repo.

References:
- Tech Image (high-level): `.claude/tech-image/conventions.md`
- Playbook (project-independent): `.claude/playbook/api.md`

## Stack selection

- **Framework/runtime:** … (e.g. Hono, Next route handlers, Express, etc.)
- **Validation library:** … (e.g. Zod)
- **Authn/authz:** … (where/how enforced)

## Where to change things (repo mapping)

- **Define routes:** …
- **Define request schemas:** …
- **Define response types:** …
- **Central error handling:** …

## Error contract (repo-specific)

- **Envelope:** …
- **Validation errors:** include path + message (and how we format them)
- **Status codes:** …

## Pagination contract (repo-specific)

- **Cursor/offset:** …
- **Response shape:** …
- **Sorting rules:** …

## Do / Don’t

- Do: validate at boundary, return consistent errors.
- Don’t: throw untyped errors across boundaries.
