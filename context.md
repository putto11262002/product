# Product Docs System — Context (Canonical)

This repo implements a DB-first Product Docs System that moves from **raw idea → product planning (Layers 1–3)** and then hands off to engineering execution (planned/partial).

This file is the canonical “mental model”: what exists, what is the source of truth, and how humans + agents should interact with it.

## North star

- Tight feedback loops; low overhead to update truth.
- Few durable sources of truth (avoid doc sprawl).
- Vertical slices as the planning/ship unit.
- “Production-provable” artifacts: observable outcomes/requirements, or explicitly marked placeholders.

## Planes (where state lives)

- **P-plane (Product DB):** SQLite (via `core/` + Drizzle) is authoritative for Layers 1–4 and execution artifacts.
- **T-plane (Repo knowledge):** repo-local knowledge that bridges planning to implementation:
  - Tech Image: `.claude/tech-image/**`
  - Project Bindings: `.claude/rules/**`
  - Local playbooks subset: `.claude/playbook/**`
- **Π-plane (Company policy):** `playbook/**` (portable policy library).

## Repo-local config files (planning UX)

These are repo-owned config files used by the CLI and the PM orchestrator:

- `.product.json`: repo defaults so tools can infer `product` context (convenience; not policy).
- `.product/playbook.lock.json`: pins which subset of `playbook/**` is synced into the repo's `.claude/playbook/**` (deterministic policy subset).

### `.product/playbook.lock.json` (policy pin + subset)

Intended purpose: deterministic “policy sync” from central `playbook/**` → local `.claude/playbook/**`:

- pin a specific policy version (git ref/sha)
- select a subset of files/topics to copy
- define destination path

Example shape:

```json
{
  "version": 1,
  "source": { "repo": "sabai-internal", "path": "playbook" },
  "ref": "a1b2c3d4e5f6",
  "include": ["index.md", "README.md", "GOVERNANCE.md", "hono.md", "hono/**"],
  "destination": ".claude/playbook"
}
```

Note: the sync mechanism is planned; today, the “local playbooks subset” is typically a checked-in folder under `.claude/playbook/**`.

## Canonical notation (stable keys)

Stable keys never renumber; deprecate instead.

- `O-*` outcomes
- `FR-*` / `NFR-*` stable requirements (registry)
- `W-*` workflow inventory items
- `W*` active workflow cards (versioned; one active per workflow)
- `S-*` slice cards (vertical shipping contracts)
- `D-*` ADR/decision keys (execution ADRs are the “blocking” ADR class)

## Layers (product-side planning)

Product layers are intentionally implementation-agnostic.

- **Layer 1 (initiative intent):** brief + outcomes + requirements registry + initiative targeting (`included|deferred|out_of_scope`).
- **Layer 2 (behavior + plan):** workflow inventory (`W-*`) + active workflow cards (`W*`) + slice cards (`S-*`).
- **Layer 3 (handoff boundary):** slice build sheet (stories/AC + categorized tasks; tech placeholders allowed).
- **Layer 4 (ops record):** release & ops notes (append-only).

### “Tech placeholders” in Layer 3 (important)

Build sheets may include placeholders/TBDs (e.g. “send email”, “persist document”, “API contract TBD”).

- Treat placeholders as **intent**, not architecture.
- Resolve them during engineering execution planning using Tech Image / Project Bindings / codebase context.
- If a placeholder implies a new primitive/vendor/infra/security posture, stop and open an execution ADR (don’t guess).

## Core implementation components (what exists in this repo)

- **Product API (services + schema):** `api/**`
- **Product CLI (deterministic interface):** `cli/**`
  - Uses `product <domain> <command>` with flags and (sometimes) JSON/Markdown files as input; outputs Markdown
  - Supports repo defaults via `.product.json` (see `cli/src/repoContext.ts`)
- **Claude adapter kit (to copy into target repos):** `claude/.claude/**`
  - In adopter repos, these live at repo-root `.claude/**`.

## Orchestrator architecture (new primary UX up to Build Sheet)

The preferred user experience is a **single PM-orchestrator** that can drive the flow from raw idea to build sheet with explicit human gates.

Key idea: separate “drafting” from “committing”.

- **Main agent (PM orchestrator):**
  - Holds the end-to-end mental model (stages, invariants, loops).
  - Reads current DB state and repo defaults to detect the current stage.
  - Asks the human for required decisions (`HI`) and confirms before writing.
  - Executes deterministic DB writes via `product` CLI and verifies via reads.
  - Stops once the build sheet is ready for engineering handoff.

- **Built-in subagent (read-heavy I/O):**
  - Used as an input→output function to draft proposals and explore context.
  - Uses stage-specific drafting templates stored under `.claude/skills/**/assets/**` (loaded only when needed).
  - Returns concise artifacts (proposal + questions), not DB writes.

- **Skills (stage modules):**
  - Reuse the existing layer skills (scoped playbooks) under `.claude/skills/**`.
  - Load only the current stage’s skill; keep context small.

- **Policy subset (local playbooks):**
  - The orchestrator should prefer `.claude/playbook/**` as the local policy surface.
  - If `.product/playbook.lock.json` exists, treat it as the intended pin + subset for that local policy.
  - If the lockfile is missing or the local subset is missing, proceed with what’s available and surface the gap explicitly (don’t guess).

### Orchestrator system prompt and templates

- In adopter repos: `.claude/prompts/**` and `.claude/skills/**/assets/**`
- In this repo (adapter kit): `claude/.claude/prompts/**` and `claude/.claude/skills/**/assets/**`

## Human-in-loop (`HI`) policy

- Humans provide: clarifications, approvals, and choice among options.
- Agents do not silently guess; if blocked, they return explicit questions/options.
- DB writes happen only after explicit human confirmation.

## Recommended reading order

1) `context.md` (this file)
2) `context_fn.md` (functional/state-transition lens)
3) `claude/.claude/product_docs/reference.md` (always-on operating invariants)
4) `playbook/README.md` + `playbook/GOVERNANCE.md` (company policy rules)
