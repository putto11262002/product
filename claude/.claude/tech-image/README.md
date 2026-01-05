# Tech Image — Authoring Guide

## Purpose

Tech Image is the repo’s **high-level system model + governance**. It answers:

- “Where does this change live?”
- “Does this fit existing primitives?”
- “What rules of engagement apply (ops/security/ownership)?”

It is **not** a coding style guide.

- Project-independent “how-to” patterns belong in `.claude/playbook/**`.
- Repo-specific binding and wiring belongs in `.claude/rules/**`.

## Scope (what belongs here)

- **System map**: components, boundaries, interfaces, ownership, change surfaces.
- **Primitives inventory**: what is supported / not supported / unknown (DB/queues/auth/storage/etc.).
- **Governance**: RED triggers, operational minimum bar, security posture (high-level).

## Non-goals

- No low-level conventions, snippets, or “where exactly in this repo to put code”.
- No step-by-step implementation instructions (those belong in execution plans/runs).

## Writing rules

- Prefer **pointers** over prose:
  - “UI primitives use shadcn; see `.claude/rules/ui.md`”
  - “API validation uses zod; see `.claude/rules/api.md`”
- Keep it **system-type adaptive**:
  - Monolith, microservices, CLIs, mobile apps, data pipelines should all fit.
- Make unknowns explicit:
  - Use “Unknown / TBD” sections instead of guessing.
- Keep ADR triggers crisp:
  - List “RED triggers” in `index.md` and repeat only where needed.

## When to update

- New component / boundary / ownership change.
- New primitive adopted (or explicitly rejected).
- New operational requirement becomes “always true” (rollout, observability, incident response).
- **Execution ADR reconciliation**:
  - When an execution ADR is approved, incorporate the decision into Tech Image via `/tech-image-update`.
  - After merge, mark the ADR reconciled with `product execution-adr reconcile --execution-adr-id "<executionAdrId>" --reconciled-ref "<commit|PR|path@rev>"`.

## File conventions

- Keep changes **minimal and diff-friendly** (smallest file set).
- Prefer **editing existing files** over adding new files.
- Make unknowns explicit with `Unknown / TBD` rather than guessing.
- For reconciled decisions, include the ADR key in the updated section (e.g. “Ref: ADR-12 (Option A)”).

## Component writeup template (copy/paste)

```md
## <component-name>
- **Purpose:** …
- **Owns:** …
- **Interfaces:** HTTP | events | jobs | CLI | library
- **Primary change surfaces:** …
- **Constraints:** …
- **Ownership:** team/contact + escalation
- **Pointers:** code paths + `.claude/rules/**` links + playbooks if relevant
```

## Primitive entry template (copy/paste)

```md
## <primitive>
- **Status:** supported | not_supported | unknown
- **Where:** …
- **Typical use:** …
- **Constraints:** …
- **RED trigger:** what requires an execution ADR
```

## Change-surface pointer template (copy/paste)

```md
## Change surface map (quick pointers)

- **Add API endpoint:** …
- **Add DB migration:** …
- **Add background job:** …
- **Add UI route/screen:** …
- **Add telemetry:** …
```
