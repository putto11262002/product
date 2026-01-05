# System Model (Functional Notation) — Orchestrator-Aligned

This document explains the Product Docs System as **state + transitions**, aligned with the new **PM-orchestrator** UX (raw idea → Layer 1 → Layer 2 → slices → build sheet).

## Planes (where state lives)

- **P-plane (Product DB):** `product.*` is authoritative for product artifacts and execution state.
- **T-plane (Repo knowledge):** `.claude/tech-image/**`, `.claude/rules/**`, `.claude/playbook/**`
- **Π-plane (Company policy):** `playbook/**`

## Identity + interaction variables

- `P`: product identity
- `I`: initiative identity (within `P`)
- `S`: slice identity (within `I`)
- `R`: repo identity
- `HI`: human input (clarifications, edits, approvals/choices)

Assumption (common case): one repo per product, so `P ≡ R`.

## Artifact variables (states)

### Product-layer artifacts (P-plane)

- `L1(I)`: brief + outcomes + requirements registry + initiative targeting
- `L2(I)`: workflows (`W-*`, active `W*`) + slices (`S-*`)
- `BS(S)`: build sheet for slice `S` (Layer 3; handoff boundary)

### Context snapshot (grounding)

- `CTX(R)`: current grounded context needed to act:
  - DB reads (current initiative/slice, existing artifacts)
  - repo defaults (`.product.json`)
  - minimal repo knowledge pointers (Tech Image/bindings indices)
  - policy sync intent (optional): `.product/playbook.lock.json`

### Policy subset (local playbooks)

- `POLICY`: central company playbooks (`playbook/**`)
- `LOCK_playbook(R)`: policy lockfile (`.product/playbook.lock.json`)
- `LP(R)`: local playbooks subset in repo (`.claude/playbook/**`)

Deterministic sync (planned):

- `LP(R) = f_policy_sync(POLICY, LOCK_playbook(R))`

### Orchestrator control state

- `Stage ∈ { L1, Workflows, Slices, BuildSheet, Done }`
- `Draft`: a human-reviewable proposal artifact
- `ΔP`: a deterministic DB write-set (atomic `product` CLI operations)

## Subagent function (draft-only)

We use the built-in `general-purpose` subagent as a read-only input→output function:

- `Draft = f_task(Template, Inputs, CTX(R))`

Where `Template` is a stage-specific drafting template stored inside the relevant stage skill under `.claude/skills/**/assets/**` (e.g. Layer 1 uses `.claude/skills/product-layer1/assets/l1-intake-synth.md`).

The subagent returns a proposal and questions; it does not write to the DB.

## Human review

- `ApprovedDraft | Questions = f_human(Draft, HI)`

## Commit (deterministic writes)

- `ΔP = f_commit(Stage, ApprovedDraft)`
- `CTX'(R) = f_context(R)` (re-read state to verify and continue)

## Stage detection

- `Stage = f_stage(CTX(R))` (pick the earliest incomplete stage)

## PM orchestrator step (single public loop)

The orchestrator is a state machine that advances one unit of progress per iteration:

- `Result = f_pm_step(CTX(R), Input0, HI) -> { ΔP, CTX'(R), Stage' } | { Questions }`

Interpretation:
- If blocked, return `Questions` and wait for updated `HI`.
- If unblocked, apply `ΔP`, refresh `CTX'`, and advance `Stage'`.

## Stage-specific propose→commit (conceptual)

These are not separate user-facing commands; they describe the orchestration logic.

### Raw input → Layer 1

- `Draft_L1 = f_task(l1-intake-synth, Input0, CTX(R))`
- `L1(I) = apply(f_commit(L1, ApprovedDraft_L1), P-plane)`

### Layer 1 → workflows (Layer 2)

- `Draft_W = f_task(l2-workflow-map, L1(I), CTX(R))`
- `L2_workflows(I) = apply(f_commit(Workflows, ApprovedDraft_W), P-plane)`

### Workflows → slices

- `Draft_S = f_task(l2-slice-cutter, L2_workflows(I), L1(I), CTX(R))`
- `L2_slices(I) = apply(f_commit(Slices, ApprovedDraft_S), P-plane)`

### Slices → build sheet (Layer 3)

- `Draft_BS = f_task(l3-buildsheet-drafter, S, L2_workflows(I), L1(I), CTX(R))`
- `BS(S) = apply(f_commit(BuildSheet, ApprovedDraft_BS), P-plane)`

## Invariants (always true)

- Product layers (L1–L3) are implementation-agnostic; build sheets may contain tech placeholders but not repo-specific commitments.
- Human input is explicit (`HI`): the system does not silently guess missing decisions.
- Subagent work is draft-only; main orchestrator performs DB writes and verification.
- Stable keys never renumber; deprecate instead.
