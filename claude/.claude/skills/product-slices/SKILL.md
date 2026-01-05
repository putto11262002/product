---
name: product-slices
description: Use when creating, revising, or auditing Product Docs Layer 2 slice cards (S-*), including inclusion sets (requirement keys + workflow step ids) for an initiative using the `product` CLI (flags/files in → Markdown out), grounded on Layer 1 + workflows.
allowed-tools: Bash, Read, Grep, Glob, Edit
---

@.claude/product_docs/reference.md

## Scope

This skill covers **Product Docs Layer 2 slice cards** for a product initiative:

- `S-*` slice cards (initiative-scoped)
- Slice inclusions: requirement keys + workflow step ids

This skill may read previous layers to ground decisions:

- Layer 1 (brief/outcomes/targets + FR/NFR registry)
- Workflow inventory/cards (W-* and W* steps) to select step ids safely

This skill does **not** cover build sheets, slice stories/tasks (Layer 3), ops notes (Layer 4), or ADRs (unless the user explicitly asks).

## Output contract

- Produce **Markdown**.
- When changes are needed, output **the exact `product ...` CLI commands** to run.
- Only run write commands after explicit human confirmation; verify via read commands.

## Working method (repeatable workflow)

## Drafting template (subagent)

When you need to draft slice artifacts, use the built-in `general-purpose` subagent with:

- `.claude/skills/product-slices/assets/l2-slice-cutter.md`

### 1) Ground on current state (read-only)

Always start from an **initiativeId**. Reads that prevent guesswork:

- `product initiative show --id <initiativeId>` (Layer 1 bundle: brief/outcomes/targets)
- `product requirement list` (stable FR/NFR registry for the product)
- `product workflow list --initiative-id <initiativeId>` + `product workflow show --id <workflowId>` (to discover valid workflow step ids)
- `product slice list --initiative-id <initiativeId>` + `product slice show --id <sliceId>` (existing S-* and their inclusions)

If you can’t identify the correct initiative, ask for **initiativeId** (preferred).

### 2) Interpret the task (pick a playbook)

- **Audit** (read-only): check traceability + correctness; propose minimal deltas.
- **Cut**: create/update slice cards (S-*) as “vertical shipping contracts”.
- **Include**: replace slice inclusions atomically (requirements + workflow steps).
- **Revise**: refine slice scope (includedSummary/exclusions/DoD) and then adjust inclusions.
- **Status**: set slice status (`planned|active|shipped|deprecated`).

#### Playbooks (progressive disclosure)

Load only the playbook you need.

- Audit: `references/audit.md`
- Cut: `references/cut.md`
- Include: `references/include.md`
- Revise: `references/revise.md`
- Status: `references/status.md`

### 3) Layer 2 rules (quality gates)

#### Dependency gates (Layer 1 + workflows → slices)

- Do **not** invent new `FR-*` / `NFR-*` keys while cutting slices.
- Slice requirement inclusions must refer to **existing** product requirement keys (service validates this).
- Slice workflow step inclusions must refer to **existing** workflow steps and must belong to the slice’s initiative (service validates this).
- If you can’t reference a workflow step id (because the W* card isn’t published yet), stop and propose publishing the needed W* card first.

#### Slice identity + scope gates

- Keep keys stable (don’t renumber). Prefer `deprecated` over deleting.
- A slice is a “ship-vertical” contract:
  - Include only the requirements and workflow steps needed for a coherent, demoable increment.
  - It’s OK if a slice spans multiple workflows.
- Prefer fewer, clearer slices over many micro-slices.

#### Inclusion strategy

- `requirementKeys` is the “what must be true” contract (FR/NFR).
- `workflowStepIds` is the “where in behavior we’re shipping” anchor for traceability.
- It’s acceptable to include requirements without steps early (and vice versa), but call out the gap explicitly and propose the missing link.

### 4) Produce a minimal change plan

Output:

- **State summary** (slices that exist + current inclusions)
- **Proposed changes** (new/updated slice cards and/or inclusions)
- **Commands** (exact `product ...` commands to run)

### 5) Verify after writes

After writes:

- `product slice list --initiative-id <initiativeId>`
- `product slice show --id <sliceId>` (inclusions match)

## Checklists

### Slice card checklist (S-*)

- Key is stable `S-*`
- `includedSummary` is human-readable and matches inclusions
- Explicit exclusions and DoD exist (even if short)
- Status matches reality (`planned|active|shipped|deprecated`)

### Inclusions checklist

- Requirement keys exist in the product registry
- Workflow step ids exist and belong to this initiative
- Inclusions are “minimal but sufficient” for the slice demo

## CLI command shapes (copy/paste)

### List slices (read)
```bash
product slice list --initiative-id "…uuid…"
```

### Show slice (read)
```bash
product slice show --id "…uuid…"
```

### Upsert slice (S-*)
```bash
product slice upsert \
  --initiative-id "…uuid…" \
  --key "S-1" \
  --status "planned" \
  --maturity-tag "…" \
  --demo "…" \
  --exclusion "…" \
  --dod "…"
```

### Set slice inclusions (replace inclusion sets)
```bash
product slice inclusions \
  --id "…uuid…" \
  --requirement-key "FR-…" \
  --requirement-key "NFR-…" \
  --workflow-step-id "…uuid…"
```

### Set slice status
```bash
product slice status --id "…uuid…" --status "active"
```
