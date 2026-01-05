---
name: product-workflows
description: Use when creating, revising, or auditing Product Docs Layer 2 workflows (W-* inventory + W* active workflow cards) for an initiative using the `product` CLI (flags/files in → Markdown out), grounded on Layer 1.
allowed-tools: Bash, Read, Grep, Glob, Edit
---

@.claude/product_docs/reference.md

## Scope

This skill covers **Product Docs Layer 2 workflows** for a product initiative:

- `W-*` workflow inventory items (initiative-scoped)
- `W*` active workflow cards (steps + failures + requirement links; versioned; one active)

This skill may read Layer 1 artifacts to ground decisions (initiative brief/outcomes/targets and the product requirements registry: `FR-*` / `NFR-*`).

This skill does **not** cover `S-*` slices, build sheets, ops notes, or ADRs (unless the user explicitly asks).

## Output contract

- Produce **Markdown**.
- When changes are needed, output **the exact `product ...` CLI commands** to run (including any required JSON/Markdown files).
- Only run write commands after explicit human confirmation; verify via read commands.

## Working method (repeatable workflow)

## Drafting template (subagent)

When you need to draft workflow artifacts, use the built-in `general-purpose` subagent with:

- `.claude/skills/product-workflows/assets/l2-workflow-map.md`

### 1) Ground on current state (read-only)

Always start from an **initiativeId**. Reads that prevent guesswork:

- `product initiative show --id <initiativeId>` (Layer 1 bundle: brief/outcomes/targets)
- `product requirement list` (stable FR/NFR registry for the product)
- `product workflow list --initiative-id <initiativeId>` (W-* inventory items for the initiative)
- `product workflow show --id <workflowId>` (active card + steps/failures/requirement links)

If you can’t identify the correct initiative, ask for **initiativeId** (preferred) or `(product slug + initiative key)`.

### 2) Interpret the task (pick a playbook)

Infer the intended playbook from the user prompt:

- **Audit** (read-only): coverage + consistency report; propose minimal deltas.
- **Inventory**: create/update W-* inventory items (coverage map; mostly stub details).
- **Publish**: publish a new active card (W*) for a workflow (steps + failures + requirement links).
- **Revise**: publish a new W* version to refine steps/links/failure behaviors.
- **Status**: set workflow status (`stub|active|shipped|deprecated`).

#### Playbooks (progressive disclosure)

Load only the playbook you need.

- Audit: `references/audit.md`
- Inventory: `references/inventory.md`
- Publish: `references/publish.md`
- Revise: `references/revise.md`
- Status: `references/status.md`

### 3) Layer 2 rules (quality gates)

#### Dependency gates (Layer 1 → Layer 2)

- Do **not** invent new `FR-*` / `NFR-*` keys while writing workflows.
- If a needed requirement does not exist, stop and propose a Layer 1 change (or open an ADR if ambiguity blocks precision).
- When linking requirements, use **only keys that exist** in the product registry (the service validates this).

#### W-* inventory gates

- Keep keys stable (don’t renumber). Prefer deprecating over rewriting history.
- `linkedFrNfr` is the coverage map: include requirement keys the workflow is meant to cover (can be empty for stubs).
- Keep W-* inventory factual; detailed “how” belongs in W* cards.

#### W* active card gates

- Steps must have unique `stepNumber` starting from 1 (the service enforces uniqueness).
- Use `workflowRequirementKeys` for requirements that span the whole workflow; use per-step `requirementKeys` for step-specific traceability.
- Each step should include at least one plausible failure behavior when relevant (permission/validation/conflict/unavailable/partial/other).
- Failure types are limited to:
  - `permission_denied`, `validation_failed`, `conflict`, `unavailable`, `partial_completion`, `other`

### 4) Produce a minimal change plan

Output:

- **State summary** (what exists now)
- **Proposed changes** (what to add/update)
- **Commands** (exact `product ...` commands to run)

### 5) Verify after writes

After writes:

- `product workflow list --initiative-id <initiativeId>` (inventory updated)
- `product workflow show --id <workflowId>` (active card published/updated as expected)

## Checklists

### Workflow inventory checklist (W-*)

- Key is stable `W-*`
- Name reflects a user-goal workflow (not an implementation component)
- Status set appropriately (`stub|active|shipped|deprecated`)
- `linkedFrNfr` covers included requirements (or explicitly empty with rationale)

### Active card checklist (W*)

- Steps are in order with unique numbers
- Step titles are user-facing actions, not system internals
- Requirement links are valid and scoped to the product
- Failure behaviors cover realistic issues for the step

## CLI command shapes (copy/paste)

### List workflows (read)
```bash
product workflow list --initiative-id "…uuid…"
```

### Show workflow (read)
```bash
product workflow show --id "…uuid…"
```

### Upsert workflow (W-* inventory item)
```bash
product workflow upsert \
  --initiative-id "…uuid…" \
  --key "W-1" \
  --name "…" \
  --status "stub" \
  --note "…" \
  --linked-fr-nfr "FR-…" \
  --linked-fr-nfr "NFR-…"
```

### Publish workflow card (W* active version)
Simple steps (repeat `--step` in order):
```bash
product workflow publish \
  --id "…uuid…" \
  --summary "…" \
  --proof-note "…" \
  --requirement-key "FR-…" \
  --step "num=1,title=…,description=…,requirement=FR-…"
```

Complex steps (use `--step-file steps.json`):
```bash
product workflow publish --id "…uuid…" --step-file steps.json
```

`steps.json` schema:
```json
[
  {
    "stepNumber": 1,
    "title": "Step title",
    "description": "...",
    "proofNotes": ["note1"],
    "requirementKeys": ["FR-1"],
    "failures": [{ "type": "validation", "behavior": "Error message", "sortOrder": 1 }]
  }
]
```

### Set workflow status
```bash
product workflow status --id "…uuid…" --status "active"
```
