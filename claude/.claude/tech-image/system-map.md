# System Map (components + ownership)

## Overview

- **Repo type:** monolith | monorepo | multi-service | library-only | other
- **Primary runtime(s):** …
- **Primary interfaces:** HTTP | events | jobs | CLI | mobile | other

## Components (table)

| Component | Purpose | Owns | Interfaces | Owner | Pointers |
|---|---|---|---|---|---|
| … | … | … | … | … | `path/**` |

## Components (details)

## Example: web-app
- **Purpose:** …
- **Owns:** …
- **Interfaces:** …
- **Primary change surfaces:** routes, UI screens, server actions, background jobs
- **Constraints:** …
- **Ownership:** …
- **Pointers:** `apps/web-app/**`, `.claude/rules/ui.md`, `.claude/rules/api.md`

## Change surface map (quick pointers)

| Change | Primary surface | Pointers |
|---|---|---|
| Add API endpoint | … | … |
| Add DB migration | … | … |
| Add background job | … | … |
| Add UI route/screen | … | … |
| Add telemetry | … | … |

## Ownership

- **Team / contact:** …
- **Escalation path:** …
