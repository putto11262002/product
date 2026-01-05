---
name: product-layer1
description: Use when creating, revising, auditing, or populating Product Docs Layer 1 (brief + outcomes O-* + stable requirements FR-*/NFR-* + initiative targeting) using the `product` CLI (flags/files in → Markdown out).
allowed-tools: Bash, Read, Grep, Glob, Edit
---
@.claude/product_docs/reference.md

## Scope

This skill covers **Product Docs Layer 1** for a product initiative:

- Product Brief (per initiative)
- Outcomes (`O-*`)
- Stable requirements registry (`FR-*`, `NFR-*`)
- Initiative requirement targeting (`included|deferred|out_of_scope`)

This skill does **not** cover `W-*` / `W*` workflows, `S-*` slices, build sheets, or ops notes (unless the user explicitly asks).

## Output contract

- Produce **Markdown**.
- When changes are needed, output **the exact `product ...` CLI commands** to run (including any required JSON/Markdown files).
- Only run write commands after explicit human confirmation; verify via read commands.

## Working method (repeatable workflow)

## Drafting template (subagent)

When you need to draft Layer 1 artifacts, use the built-in `general-purpose` subagent with:

- `.claude/skills/product-layer1/assets/l1-intake-synth.md`

### 1) Ground on current state (read-only)

Use these reads to avoid guesswork:

- `product product list`
- `product initiative list` (uses `.product.json` `productId`, or pass `--product-id <productId>`)
- `product initiative show --id <initiativeId>` (or `--key <initiativeKey>` if `.product.json` is set)
- `product requirement list` (uses `.product.json` `productId`, or pass `--product-id <productId>`)
- `product requirement show --id <requirementId>` (or `--key <FR-*/NFR-*>` if `.product.json` is set)

If you cannot identify the correct initiative, ask for **initiativeId** (preferred) or `(product slug + initiative key)`.

### 2) Interpret the task (pick a playbook)

Infer the intended playbook from the user prompt:

- **Audit** (read-only): report gaps and propose minimal fixes.
- **Populate**: convert messy spec into requirements/outcomes/targeting.
- **Revise**: split bundled requirements; tighten measurability; add proof placeholders.
- **Retarget**: adjust included/deferred/out_of_scope for this initiative.
- **Scaffold**: create product + init initiative + brief shell.

#### Playbooks (progressive disclosure)

Use the relevant playbook for the chosen playbook. Don’t load all of them at once.

- Audit: `references/audit.md`
- Populate: `references/populate.md`
- Revise: `references/revise.md`
- Retarget: `references/retarget.md`
- Scaffold: `references/scaffold.md`

### 3) Enforce Layer 1 rules (quality gates)

#### Requirements (FR/NFR)

- Write requirements in **observable language** (event/metric/log/dashboard) or include a proof placeholder.
- Keep one requirement = one behavior/invariant (split bundles).
- Preserve stable keys; never renumber (deprecate instead).

**FR rule:** include failure behavior (at least 1), even if it’s “deferred behavior” with explicit notes.  
**NFR rule:** must be quantified/scope-bound; **must not** have `failureModes`.

#### Outcomes (O-*)

- Each outcome has:
  - ≥ 1 `successSignals`
  - ≥ 1 `guardrailSignals`
- Outcomes describe “how we know it works”, not solution design.

#### Brief

- Brief is intent + scope + risk framing, not architecture.
- If a dependency exists, ensure at least one requirement captures failure behavior when it fails/unavailable.

### 4) Produce a minimal change plan

Output:

- **State summary** (what exists now)
- **Proposed changes** (what to add/update)
- **Commands** (exact JSON to run via `product` CLI)

If ambiguity blocks correctness, open an ADR request (or propose doing so) rather than guessing.

### 5) Verify after writes

After writes, validate with:

- `product initiative show --id <initiativeId>` (brief/outcomes/targeted requirements)
- `product requirement list` (registry updated as expected)

## Checklists

### FR checklist

- Single behavior/invariant (not a bundle)
- Success condition + failure behavior
- Proof hook present (real or placeholder)
- Key is stable `FR-*`

### NFR checklist

- Quantified target (latency/uptime/error rate/cost/retention/RPO/RTO/etc.)
- Clear scope boundary (“for which action/flow/system surface”)
- Proof hook present (real or placeholder)
- `failureModes` is empty
- Key is stable `NFR-*`

### Outcome checklist

- Has success + guardrail signals
- Signals are observable or explicit placeholders
- Tied to this initiative window

### Targeting checklist

- Included matches initiative scope
- Deferred/out_of_scope captured explicitly (notes if needed)
- No cross-product requirements targeted

## Recommended proof hook shape (guidance)

DB does not enforce proof schema; use a consistent convention:

```json
{
  "type": "metric|event|log|dashboard|placeholder",
  "name": "…",
  "query": "…",
  "link": "…",
  "notes": "…"
}
```

## CLI command shapes (copy/paste)

### Create product (writes `.product.json`)
```bash
product product create --name "…"
```
Slug is auto-generated from name (e.g., "My Product" → "my-product").

### Init initiative (initiative + brief atomically)
```bash
product initiative init \
  --product-id "…uuid…" \
  --key "…" \
  --name "…" \
  --status "planned" \
  --brief-status "draft" \
  --brief-problem "…" \
  --brief-target-role "…" \
  --brief-scope-in "…" \
  --brief-scope-out "…" \
  --brief-constraint "…" \
  --brief-assumption "…" \
  --brief-dependency "…" \
  --brief-risk "…" \
  --brief-blocker "…"
```

### Create requirement (FR/NFR) — auto-generated key
```bash
product requirement create \
  --kind "FR" \
  --statement "…"
```
Keys are auto-generated (`FR-1`, `FR-2`, `NFR-1`, etc.). Uses `.product.json` for `productId`.

### Upsert requirement (FR/NFR) — explicit key
```bash
product requirement upsert \
  --product-id "…uuid…" \
  --key "FR-…" \
  --kind "FR" \
  --statement "…"
```
Use `upsert` when updating an existing requirement or when you need a specific key.

### Target requirements to an initiative
```bash
product requirement target \
  --initiative-id "…uuid…" \
  --include "FR-…" \
  --include "NFR-…"
```

### Replace outcomes from a JSON file
```bash
product outcome set --initiative-id "…uuid…" --file outcomes.json
```

`outcomes.json` schema:
```json
[
  { "key": "O-1", "title": "...", "description": "...", "sortOrder": 1 }
]
```
