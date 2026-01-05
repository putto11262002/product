# Tech Image — Index

This bundle is the repo’s **high-level technical mental model**. It exists to bridge product/execution planning to the real system **without encoding implementation details**.

## How to use

- Use this first when you need to answer: “Where does this change live?” and “Does this fit existing primitives?”
- For detailed coding conventions (exact files/patterns/snippets), follow links into `.claude/rules/**` and the codebase.
- For project-independent “how-to” patterns, see `.claude/playbook/**`.

## Gate rubric (deterministic)

- **GREEN:** Fits existing primitives + conventions → proceed with execution planning.
- **YELLOW:** Unknown touchpoints but likely fits existing patterns → proceed with discovery tasks and code exploration (no ADR).
- **RED:** Requires a new primitive/vendor/infra/security model/data store → open ADR and stop planning until approved.

## Authoring rules (summary)

- Keep Tech Image **high-level** (system model + governance). No low-level wiring/snippets.
- Prefer pointers into `.claude/rules/**` (project bindings) and code paths.
- When reconciling an execution ADR, incorporate the decision and reference the ADR key.

## Files

- System map: `./system-map.md`
- Primitives inventory: `./primitives.md`
- Conventions (high-level pointers): `./conventions.md`
- Data ownership: `./data-ownership.md`
- Ops & release: `./ops-release.md`
- Optional: `./integrations.md`, `./security.md`, `./ui-platform.md`

## Coverage checklist (keep current)

- [ ] Components + ownership are listed
- [ ] Common change surfaces are described (“where to add X”)
- [ ] Primitive inventory is explicit (supported / not supported / unknown)
- [ ] Data ownership boundaries are clear
- [ ] Ops/release minimum bar is described
- [ ] Low-level conventions are linked (not duplicated)

## Decision log (optional, keep short)

Record only decisions that changed the system model/primitives/governance:

- `ADR-…`: 1-line summary + which Tech Image files were updated
