# Playbook: Inventory (W-* workflow inventory)

## Goal

Create/update the initiative’s workflow inventory (`W-*`) as a coverage map from Layer 1 requirements to user-goal workflows.

## Framework

1) Read the initiative’s targeted requirements:
   - `product initiative show --id <initiativeId>`
2) List existing workflows:
   - `product workflow list --initiative-id <initiativeId>`
3) Decide W-* items:
   - Each W-* is a user-goal workflow (e.g., “Invite a teammate”, “Export reports”).
   - Keep the inventory thin: name + coverage links + ownership/tiers if known.
4) For each workflow, set `linkedFrNfr`:
   - Prefer linking only **included** requirement keys.
   - If you include deferred keys, annotate in `notes` (why it’s tracked here).
5) Output a small batch of `product workflow upsert ...` commands.

## Do

- Keep `goal` short and user-centric (1–3 paragraphs max).
- Use `status: "stub"` for items you’re not activating in this initiative window.
- Keep keys stable; if you need to split a workflow, create a new key and deprecate the old.

## Don’t

- Don’t write step-by-step specs here (that’s W*).
- Don’t try to force a 1:1 mapping between requirements and workflows (requirements can span workflows).

## Output template (Markdown)

- **Proposed inventory changes**
  - `W-*` key → name → linked requirement keys
- **Proposed `product workflow upsert` commands** (one block per W-*)
