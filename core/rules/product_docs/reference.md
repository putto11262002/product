# Product Docs System — Reference (Always-On)

This document is the minimal “always-on” policy and operating model for the Product Docs System.

In adopter repos, this file is typically copied into the Claude adapter kit as `.claude/product_docs/reference.md` and included via `@.claude/product_docs/reference.md`.

## What this is (and why it exists)

- This file is loaded by `.claude/CLAUDE.md` and by stage skills (typically via `@.claude/product_docs/reference.md` in adopter repos).
- It exists to keep shared invariants (human-in-loop, stable keys, scope) in one place, so individual skills can stay focused and avoid repeating boilerplate.
- Keep this file short: it should fit in context every time.

## Non-negotiables

- Use the `product` CLI as the deterministic interface for reads/writes.
- Read before drafting or writing; verify by reading after writes.
- Human-in-loop: do not perform DB writes without explicit human confirmation.
- Stable keys never renumber; deprecate instead (`O-*`, `FR-*`, `NFR-*`, `W-*`, `W*`, `S-*`).

## Planning scope (PM orchestrator)

- In scope: Layer 1–3 planning (intent → workflows → slices → build sheet).
- Out of scope: engineering execution planning/coding/PRs (ok to point to the next step).

## Skills (specialization modules)

- Skills are on-demand playbooks that add specialization (workflows, quality gates, CLI shapes, best practices).
- Prefer one “primary” stage skill; load additional skills only when the task is cross-cutting.
- Drafting templates used by the Task subagent live under `.claude/skills/**/assets/**` and are loaded only when needed.

## Repo knowledge pointers

These are optional pointers to understand constraints (not required for product-side planning):

- Tech Image: `.claude/tech-image/**` (high-level system map + governance)
- Project bindings: `.claude/rules/**` (repo-specific wiring/conventions)
- Local playbooks: `.claude/playbook/**` (project-independent “how-to” patterns)
