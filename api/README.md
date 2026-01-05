# Product API

Self-contained Bun + Hono API server for the Product Docs System.

## Architecture

```
┌─────────────────────────────────────────┐
│           Docker                        │
│  ┌─────────────────────────────────┐    │
│  │  product-api (Bun + Hono)       │    │
│  │  └── :3000                      │    │
│  └─────────────────────────────────┘    │
│  ┌─────────────────────────────────┐    │
│  │  Postgres (legacy/optional)     │    │
│  │  └── :5432                      │    │
│  └─────────────────────────────────┘    │
└─────────────────────────────────────────┘
              ▲
              │ HTTP/RPC (Hono client)
              │
    ┌─────────┴─────────┐
    │                   │
┌───┴───┐         ┌─────┴─────┐
│  CLI  │         │ Web App   │
└───────┘         └───────────┘
```

This API is self-contained with:
- **Bun** - JavaScript runtime and server
- **Hono** - Fast, lightweight web framework with type-safe RPC
- **Drizzle ORM** - Type-safe database queries
- **Zod** - Schema validation
- **Postgres** - Database

## Project Structure

```
api/
├── src/
│   ├── index.ts              # Bun.serve entry point
│   ├── app.ts                # Hono app assembly + AppType export
│   ├── db/                   # Database layer
│   │   ├── schema.ts         # Drizzle schema definitions
│   │   ├── client.ts         # Database connection
│   │   └── databaseUrl.ts    # URL resolution
│   ├── services/             # Business logic
│   │   ├── product.ts
│   │   ├── read.ts
│   │   ├── workflows.ts
│   │   ├── slices.ts
│   │   ├── buildSheets.ts
│   │   ├── executionPlans.ts
│   │   ├── executionAdrs.ts
│   │   ├── executionRuns.ts
│   │   ├── decisions.ts
│   │   ├── opsNotes.ts
│   │   └── errors.ts
│   ├── modules/              # API route modules
│   │   ├── health/
│   │   ├── products/
│   │   ├── initiatives/
│   │   ├── requirements/
│   │   ├── workflows/
│   │   ├── slices/
│   │   ├── buildsheets/
│   │   ├── ops/
│   │   └── execution/
│   ├── middleware/
│   │   └── error.ts
│   └── lib/
│       ├── db.ts             # DB singleton
│       └── services.ts       # Service factories
├── package.json
├── tsconfig.json
├── drizzle.config.ts
└── Dockerfile
```

## Development

### Prerequisites

- Bun 1.1+
- PostgreSQL database (configured via `DATABASE_URL` env var)

### Local Development

```bash
# Install dependencies
bun install

# Run in development mode (with watch)
bun run dev

# Run in production mode
bun run start

# Type check
bun run type-check
```

### Environment Variables

- `PORT` - Server port (default: 3000)
- `DATABASE_URL` - PostgreSQL connection string
- `SABAI_CONFIG` - Config file path (default: `~/.sabai/config.json`)

## API Endpoints

### Health Check

```
GET /health
```

Returns:
```json
{
  "ok": true,
  "timestamp": 1234567890
}
```

## Adding New Endpoints

1. Create a new module in `src/modules/<domain>/`
2. Define routes using Hono in `route.ts`
3. Import and chain the route in `src/app.ts`
4. Use service factories from `src/lib/services.ts`

Example:
```typescript
// src/modules/products/route.ts
import { Hono } from "hono";
import { productService } from "../../lib/services";

export const productsRoute = new Hono()
  .get("/", async (c) => {
    const products = await productService().listProducts();
    return c.json({ data: products });
  });

// src/app.ts
import { productsRoute } from "./modules/products/route";

export const app = new Hono()
  .onError(errorHandler)
  .route("/health", healthRoute)
  .route("/products", productsRoute); // Add here
```

## Error Handling

The API uses a global error handler that:
- Maps `ServiceError` to appropriate HTTP status codes (404, 400, 409, 500)
- Returns consistent error response format
- Logs all errors for debugging

Error response format:
```json
{
  "error": "Error message",
  "code": "ERROR_CODE",
  "details": { /* optional details */ }
}
```

## Docker

Build and run with Docker:

```bash
# Build image
docker build -t product-api .

# Run container
docker run -p 3000:3000 -e DATABASE_URL=<your-db-url> product-api
```

## Type Safety

The `AppType` export from `src/app.ts` enables end-to-end type safety when using Hono RPC client:

```typescript
import { hc } from "hono/client";
import type { AppType } from "@sabai/product-api";

const client = hc<AppType>("http://localhost:3000");

// Fully typed requests and responses
const products = await client.products.$get();
const initiative = await client.initiatives[":id"].$get({ param: { id: "..." } });
```

## Clients

- **CLI** (`cli/`) - Terminal CLI for product docs operations
- **Web** (`web/`) - React frontend with pass-through API (depends on `@sabai/ui`, not included yet)
