# Primitives Inventory

This file lists the **technical primitives** available in this system. Keep it explicit.

## Status meanings

- `supported`: already exists and is safe to use
- `not_supported`: explicitly not in the system today
- `unknown`: not mapped yet (treat as YELLOW until confirmed; may become RED if it implies new infra/security model)

## Table (quick scan)

| Primitive | Status | Where | Notes | RED trigger |
|---|---|---|---|---|
| Authn/Authz | unknown | | | new auth model / privilege boundary |
| Email | unknown | | | new provider/deliverability requirements |
| Payments | not_supported | | | introducing payments |
| File uploads | unknown | | | new storage/CDN requirements |
| Realtime | not_supported | | | websockets/streaming/sync |
| Search | unknown | | | new index/store |
| Background jobs/queues | unknown | | | new queue infra |
| Analytics | unknown | | | new tracking surface/PII |

## Details (fill only what applies)

## Authn/Authz
- **Status:** …
- **Where:** …
- **Typical use:** …
- **Constraints:** …
- **RED trigger:** …

## Realtime
- **Status:** …
- **Where:** …
- **Typical use:** …
- **Constraints:** …
- **RED trigger:** …
