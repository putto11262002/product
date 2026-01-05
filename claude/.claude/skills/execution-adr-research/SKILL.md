---
name: execution-adr-research
description: Use when researching an Execution ADR (planning blocker) to produce 2–4 resolution options and (optionally) append them via `product execution-adr option`; focuses on decision-making and Tech Image implications, not implementation.
allowed-tools: Bash, Read, Grep, Glob, Edit
---

@.claude/product_docs/reference.md
@.claude/tech-image/index.md

## Scope

This skill covers **Execution ADRs** (planning blockers) and drafting options.

This skill may read:

- Execution ADR + options (`product execution-adr show`)
- Related slice/build sheet (`product slice show`, `product build-sheet show`)
- Tech Image (`.claude/tech-image/**`) and project bindings (`.claude/rules/**`) for constraints and existing primitives

This skill does **not** implement code and does **not** approve ADRs (human-in-loop).

## Output contract

- Produce **Markdown**.
- Append options using `product execution-adr option` (flag-based).

## Research workflow (repeatable)

### 1) Load state (read-only)

- `product execution-adr show --id <executionAdrId>`
- If needed for grounding:
  - `product slice show --id <sliceId>` / `product build-sheet show --slice-id <sliceId>`
  - Read Tech Image sections relevant to the question (primitives/security/ops/system map)

### 2) Identify the decision type

Classify the ADR question into one of:

- **Primitive**: new domain primitive or storage model
- **Vendor/Library**: choose a third-party dependency
- **Infra/Ops**: new service, queue, cron, scaling, rollout requirements
- **Security/Compliance**: authz, PII, encryption, threat model
- **Contract/Boundary**: API shape, versioning, ownership, integration seams

### 3) Produce options (2–4)

For each option:

- **Title**: short and comparable
- **Proposal**: what changes in primitives, boundaries, ops, and Tech Image
- **Pros/Cons/Risks**: concrete and testable
- **Follow-ups**: what must be added to Tech Image if chosen

Rules:

- Provide at most **one** `recommended` option.
- Avoid implementation-specific details unless they impact the decision (e.g. “requires new service/secret/PCI boundary”).
- If information is missing, make it explicit as **unknowns** and propose a low-cost discovery experiment.

### 4) Append options (write)

Use `product execution-adr option` once per option, with:
- `--proposal/--proposal-file` for option markdown
- `--source "<url>"` (repeatable) to store source URLs alongside the option
