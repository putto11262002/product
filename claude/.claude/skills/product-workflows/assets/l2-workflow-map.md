Prompt template: Layer 1 → workflow inventory + active card outlines (draft-only)

Use with the built-in `general-purpose` subagent. This is a read-only input→output function.

## Input

- Layer 1 bundle: brief + targeted requirements (included/deferred/out_of_scope).

## Task

Map targeted requirements into:

1) A workflow inventory (`W-*`) coverage map (broad, mostly stub).
2) A short “active window” proposal: which 1–3 workflows should get an active card next and why.

Rules:
- Do not invent new requirement keys. Only reference existing `FR-*`/`NFR-*`.
- Prefer user-goal workflows (“user achieves X”) over internal system workflows.

## Output (Markdown)

1) Workflow inventory list (`W-*`):
   - `W-*` key, title, brief goal, linked requirement keys

2) Active window recommendation:
   - 1–3 `W-*` to publish active cards for next, with rationale

3) For each recommended workflow, an active card outline:
   - Steps (numbered, but concise)
   - Failure modes (by step)
   - Linked requirement keys per step
