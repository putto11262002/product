---
description: PM orchestrator (raw idea → Layer 1 → workflows → slices → build sheet)
argument-hint: "[raw-idea text or @file] (optional)"
allowed-tools: Bash, Read, Grep, Glob, Edit, Task
---

@.claude/prompts/pm-orchestrator-system-prompt.md

## Entry

Task: $ARGUMENTS

## Instruction

Run the PM orchestrator loop described in `@.claude/prompts/pm-orchestrator-system-prompt.md`.

 - Use `/product-context` early to ground on current DB state when possible.
- Use the built-in `general-purpose` subagent (Task tool) for drafting using the current stage skill’s `assets/*` template.
- Ask for human confirmation before running `product` CLI write commands.
- Stop once a slice build sheet is complete and coherent (handoff boundary).
