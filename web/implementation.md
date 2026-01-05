# Implementation Log (Product Web App)

Date: 2025-12-23

## Scope and approach

- Added a new web app `@sabai/product-web` under `web/` that wraps the `@sabai/product` package with a simple Bun server + React SPA.
- The web app is currently **read-first** (list/browse) with **a few atomic create commands** wired to existing `@sabai/product` services:
  - Create Product
  - Init Initiative (creates initiative + initial product brief in one transaction)

## Tech + conventions (match tasks-web)

- Runtime: Bun (`bun.serve`) + static HTML entry (`public/index.html`).
- UI: React 19 + `@sabai/ui` shadcn components imported from the shared package (no per-app shadcn setup/copy step).
- Styling: `@sabai/ui/globals.css` (Tailwind v4 + tw-animate-css).
- Icons: `lucide-react`.
- DB access:
  - Uses `getDatabase()` from `@sabai/product` to connect to Postgres.
  - Uses `createProductService(db)` for command-style writes.
  - Uses direct Drizzle queries (via `drizzle-orm`) for list/get endpoints, following the `tasks-web` pattern (query from schema, return JSON).

## Navigation + state

- Sidebar navigation via `@sabai/ui/components/ui/sidebar` (replaced the earlier tabs UI).
- Client routing is hash-based: `#/dashboard`, `#/brief`, `#/requirements`, `#/workflows`, `#/slices`, `#/build-sheets`, `#/decisions`.
- Selection persistence:
  - Product: `localStorage["product-web.productId"]`
  - Initiative: `localStorage["product-web.initiativeId.<productId>"]`

## API surface (current)

Server entry: `web/server/index.ts`

- `GET /api/products` — list products
- `POST /api/products` — create product (calls `createProductService().createProduct`)
- `GET /api/products/:productId/initiatives` — list initiatives for product
- `POST /api/products/:productId/initiatives` — init initiative (calls `createProductService().initInitiative`)

Read endpoints (for UI scaffolding / browsing):

- `GET /api/initiatives/:initiativeId/brief` — returns `{ brief, outcomes }`
- `GET /api/products/:productId/requirements`
- `GET /api/initiatives/:initiativeId/workflows`
- `GET /api/initiatives/:initiativeId/slices`
- `GET /api/products/:productId/decisions`

## UI components (notable)

- `web/src/components/project-switcher.tsx`
  - Product combobox behavior built using `Popover` + `Command` primitives (from `@sabai/ui`).
  - “Create product…” uses `Dialog` with inline error text (no toast system wired yet).
- `web/src/components/initiative-switcher.tsx`
  - Initiative combobox + “Create initiative…” dialog.
  - Initiative status uses `Select` with values aligned to `product.initiatives.status` (`planned|active|shipped|archived`).

## Error handling

- Server normalizes `ServiceError` into JSON with HTTP status mapping:
  - `NOT_FOUND` → 404
  - `VALIDATION` → 400
  - `INVARIANT_VIOLATION` → 409

## Known gaps / next steps

- The web app currently lacks the “command surface” required for full CRUD:
  - Update Product Brief (not currently provided as a service command in `@sabai/product`)
  - CRUD for workflows/cards/steps/failures, slices/inclusions, build sheets/stories/tasks, decisions/resolutions/refs
- No “active window” dashboard (next 1–2 slices) yet.
- No Sonner toaster or consistent feedback framework wired yet (recommended per the UI package docs; `@sabai/ui` is not included in this repo yet).
- Build sheets and deeper editors should likely move to `Sheet`/`Dialog` patterns similar to `apps/tasks-web` once write endpoints exist.
