---
name: product-buildsheet
description: Use when creating, revising, or auditing Product Docs Layer 3 slice build sheets (stories + acceptance criteria + categorized tasks) from an existing slice (S-*) using the `product` CLI (flags/files in → Markdown out), keeping implementation/tech as placeholders.
allowed-tools: Bash, Read, Grep, Glob, Edit
---

@.claude/product_docs/reference.md

## Scope

This skill covers **Product Docs Layer 3 build sheets** for a slice:

- Build sheet container (1:1 with slice)
- Stories (ordered) with acceptance criteria
- Tasks (categorized + status) attached to stories
- Traceability links: story ↔ requirement keys, story ↔ workflow step ids

This skill may read Layer 1–2 to ground planning (`product initiative show`, `product requirement list`, `product slice show`, `product workflow show`).

This skill does **not** introduce detailed architecture or tech stack decisions. If execution requires a new infra/library/system capability, flag an ADR (placeholder).

## Output contract

- Produce **Markdown**.
- When changes are needed, output **the exact `product ...` CLI commands** to run (including any required JSON files).
- Only run write commands after explicit human confirmation; verify via read commands.

## Playbooks (progressive disclosure)

Load only the playbook you need.

- Audit: `references/audit.md`
- Plan: `references/plan.md`
- Meta: `references/meta.md`

## Drafting template (subagent)

When you need to draft build sheet artifacts, use the built-in `general-purpose` subagent with:

- `.claude/skills/product-buildsheet/assets/l3-buildsheet-drafter.md`

## Layer 3 rules (quality gates)

### Dependency gates (Slices/Workflows → build sheet)

- Do **not** invent new `FR-*` / `NFR-*` keys.
- Do **not** invent workflow step ids.
- Prefer planning from slice inclusions:
  - Slice `requirementKeys` define the contract to satisfy.
  - Slice `workflowStepIds` anchor behavioral traceability.
- If required step ids are missing because W* cards aren’t published, stop and recommend the appropriate workflow playbook first.

### Build sheet model gates

- Build sheet is **1:1 with slice** (idempotent init).
- `product build-sheet stories --file …` is **authoritative replace** (a sync operation).
- Each story should:
  - be user/outcome oriented (not component oriented)
  - have acceptance criteria in a simple, checkable shape
  - link to at least one requirement key or workflow step id (prefer both where possible)
  - contain a small, categorized task set (execution scaffolding)

### Tech placeholders (for now)

Tasks may include placeholders like:
- “Discover existing endpoint/pattern for X”
- “Add API route for X (follow repo conventions)”
- “Add data model change for X (follow migration conventions)”
- “Add telemetry events/metrics for X”

Do not pick specific libraries, frameworks, or infra primitives here.

## CLI command shapes (copy/paste)

### Init build sheet (idempotent)
```bash
product build-sheet init --slice-id "…uuid…"
```

### Set build sheet metadata (replace)
```bash
product build-sheet meta \
  --slice-id "…uuid…" \
  --decision-bullet "…" \
  --risk "…"
```

### Set build sheet stories from a JSON file (replace)
```bash
product build-sheet stories --slice-id "…uuid…" --file stories.json
```

`stories.json` schema:
```json
[
  {
    "title": "User story",
    "key": "US-1",
    "description": "...",
    "sortOrder": 1,
    "acceptanceCriteria": {},
    "requirementKeys": ["FR-1"],
    "workflowStepIds": ["..."],
    "tasks": [
      { "title": "Task name", "category": "backend", "status": "todo", "sortOrder": 1 }
    ]
  }
]
```
