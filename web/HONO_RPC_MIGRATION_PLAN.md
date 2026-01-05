# Hono RPC Migration Plan

## Current State Analysis

### Current Architecture
- **Framework**: Bun's native `serve()` API
- **Route Definition**: Object-based routes in `serve({ routes: {...} })`
- **Client API Calls**: Direct `fetch()` calls throughout components
- **Type Safety**: Manual types, no automatic inference
- **Error Handling**: Manual error response parsing

### Current Server Structure
```typescript
import { serve } from "bun";

const server = serve({
  port: 3001,
  routes: {
    "/api/health": { GET() {...} },
    "/api/products": { GET() {...}, POST() {...} },
    "/api/products/:productId": { GET() {...} },
    // ... many separate route objects
  },
  fetch(req) {
    // Fallback for SPA
  }
});
```

### Current Client Calls
```typescript
const res = await fetch(`/api/products/${productId}/requirements`);
const json = await res.json();
setRequirements(json.data);
```

**Problems:**
- ❌ No type safety between client and server
- ❌ Manual error handling everywhere
- ❌ Repeated fetch/json parsing code
- ❌ Easy to make typos in URLs
- ❌ No automatic type inference for responses

---

## Desired State

### New Architecture
- **Framework**: Hono with RPC
- **Route Definition**: Single chained Hono app (critical for type inference)
- **Client API Calls**: Type-safe Hono RPC client
- **Type Safety**: Automatic end-to-end type inference
- **Error Handling**: Centralized, type-safe errors

### New Server Structure
```typescript
import { Hono } from "hono";
import { serve } from "bun";
import homepage from "../public/index.html";

// All routes in ONE chain (required for type inference)
const api = new Hono()
  .get("/health", (c) => c.json({ status: "healthy" }))
  .get("/products", async (c) => {
    const rows = await db.select().from(products);
    return c.json({ data: rows });
  })
  .post("/products", async (c) => {
    const body = await c.req.json();
    // ...
    return c.json({ data: created }, 201);
  })
  .get("/products/:productId", async (c) => {
    const productId = c.req.param("productId");
    // ...
  })
  .get("/products/:productId/requirements", async (c) => {
    // ...
  })
  .post("/products/:productId/requirements", async (c) => {
    // ...
  });
  // ... all routes chained

export type ApiType = typeof api;

const server = serve({
  port: 3001,
  fetch(req) {
    const url = new URL(req.url);

    // API requests → Hono
    if (url.pathname.startsWith('/api')) {
      return api.fetch(req);
    }

    // Everything else → SPA
    return homepage as any;
  }
});
```

### New Client Structure
```typescript
import { hc } from "hono/client";
import type { ApiType } from "../server";

const client = hc<ApiType>("/api");

// Type-safe calls with full inference
const res = await client.products[":productId"].requirements.$get({
  param: { productId }
});

if (res.ok) {
  const json = await res.json();
  setRequirements(json.data); // ✅ Fully typed!
}
```

---

## Migration Plan

### Phase 1: Install Dependencies
**Files to modify:**
- `web/package.json`

**Actions:**
1. Install Hono:
   ```bash
   bun add hono
   ```

### Phase 2: Create Hono API Server
**Files to create:**
- `web/server/api.ts` - Main Hono app with all routes

**Structure:**
```typescript
import { Hono } from "hono";
import { db } from "./db"; // or wherever DB is

const api = new Hono()
  // Health check
  .get("/health", (c) => {
    return c.json({ status: "healthy", timestamp: new Date().toISOString() });
  })

  // Products
  .get("/products", async (c) => {
    const rows = await db.select().from(products);
    return c.json({ data: rows });
  })
  .post("/products", async (c) => {
    const body = await c.req.json();
    const result = await productService.createProduct(body);
    return c.json({ data: result }, 201);
  })
  .get("/products/:productId", async (c) => {
    const productId = c.req.param("productId");
    const row = await db.select().from(products).where(eq(products.id, productId));
    if (!row.length) return c.json({ error: "Not found" }, 404);
    return c.json({ data: row[0] });
  })

  // Initiatives
  .get("/products/:productId/initiatives", async (c) => {
    const productId = c.req.param("productId");
    const rows = await db.select().from(initiatives).where(eq(initiatives.productId, productId));
    return c.json({ data: rows });
  })
  .post("/products/:productId/initiatives", async (c) => {
    const productId = c.req.param("productId");
    const body = await c.req.json();
    const result = await productService.initInitiative({ productId, ...body });
    return c.json({ data: result }, 201);
  })

  // Brief
  .get("/initiatives/:initiativeId/brief", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    // ... fetch brief
    return c.json({ data: { brief, outcomes } });
  })

  // Requirements
  .get("/products/:productId/requirements", async (c) => {
    const productId = c.req.param("productId");
    const rows = await db.select().from(requirements).where(eq(requirements.productId, productId));
    return c.json({ data: rows });
  })
  .post("/products/:productId/requirements", async (c) => {
    const productId = c.req.param("productId");
    const body = await c.req.json();
    const result = await productService.upsertRequirement({ productId, requirement: body });
    return c.json({ data: result }, 201);
  })

  // Workflows
  .get("/initiatives/:initiativeId/workflows", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    // ... fetch workflows with refs
    return c.json({ data });
  })

  // Slices
  .get("/initiatives/:initiativeId/slices", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    const rows = await db.select().from(slices).where(eq(slices.initiativeId, initiativeId));
    return c.json({ data: rows });
  })

  // Decisions
  .get("/initiatives/:initiativeId/decisions", async (c) => {
    const initiativeId = c.req.param("initiativeId");
    const rows = await db.select().from(decisions).where(eq(decisions.initiativeId, initiativeId));
    return c.json({ data: rows });
  });

export type ApiType = typeof api;
export default api;
```

**CRITICAL:** All routes MUST be in ONE chain. Do NOT split into separate chains like:
```typescript
// ❌ WRONG - breaks type inference
const products = new Hono().get("/products", ...).post("/products", ...);
const api = new Hono().route("/", products); // Type inference lost!

// ✅ CORRECT - preserves type inference
const api = new Hono()
  .get("/products", ...)
  .post("/products", ...);
```

### Phase 3: Update Server Entry Point
**Files to modify:**
- `web/server/index.ts`

**Changes:**
```typescript
import { serve } from "bun";
import api from "./api";
import homepage from "../public/index.html";

const server = serve({
  port: 3001,
  fetch(req) {
    const url = new URL(req.url);

    // API routes → Hono
    if (url.pathname.startsWith('/api')) {
      return api.fetch(req);
    }

    // Everything else → SPA
    return homepage as any;
  },
});

console.log(`Product web running at http://localhost:${server.port}`);
```

### Phase 4: Create RPC Client Utility
**Files to create:**
- `web/src/lib/api.ts` - Client-side RPC client

**Structure:**
```typescript
import { hc } from "hono/client";
import type { ApiType } from "../../server/api";

export const api = hc<ApiType>("/api");

// Optional: Create typed helper functions if needed
export async function getProducts() {
  const res = await api.products.$get();
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}
```

### Phase 5: Migrate Client API Calls
**Files to modify:**
- `web/src/App.tsx` - Main component with all data fetching

**Migration pattern:**

**Before:**
```typescript
const refreshProducts = async () => {
  setProductsLoading(true);
  try {
    const res = await fetch("/api/products");
    const json = await res.json();
    setProducts(json.data);
  } catch (err) {
    console.error("Failed to load products", err);
  } finally {
    setProductsLoading(false);
  }
};
```

**After:**
```typescript
import { api } from "@/lib/api";

const refreshProducts = async () => {
  setProductsLoading(true);
  try {
    const res = await api.products.$get();
    if (!res.ok) throw new Error("Failed to fetch products");
    const json = await res.json();
    setProducts(json.data); // ✅ Fully typed!
  } catch (err) {
    console.error("Failed to load products", err);
  } finally {
    setProductsLoading(false);
  }
};
```

**RPC Client Patterns:**

```typescript
// GET /api/products
await api.products.$get();

// POST /api/products
await api.products.$post({ json: { name: "New Product", slug: "new-product" } });

// GET /api/products/:productId
await api.products[":productId"].$get({ param: { productId: "123" } });

// GET /api/products/:productId/requirements
await api.products[":productId"].requirements.$get({ param: { productId: "123" } });

// POST /api/products/:productId/requirements
await api.products[":productId"].requirements.$post({
  param: { productId: "123" },
  json: { key: "FR-1", kind: "FR", statement: "..." }
});

// GET /api/initiatives/:initiativeId/brief
await api.initiatives[":initiativeId"].brief.$get({ param: { initiativeId: "456" } });
```

### Phase 6: Add Error Handling Middleware
**Files to modify:**
- `web/server/api.ts`

**Add middleware:**
```typescript
import { Hono } from "hono";

const api = new Hono()
  // Error handling middleware
  .onError((err, c) => {
    console.error("API Error:", err);

    if (err instanceof ServiceError) {
      const status =
        err.code === "NOT_FOUND" ? 404
        : err.code === "VALIDATION" ? 400
        : err.code === "INVARIANT_VIOLATION" ? 409
        : 400;

      return c.json({
        error: err.message,
        code: err.code,
        details: err.details ?? null
      }, status);
    }

    return c.json({ error: "Internal Server Error" }, 500);
  })

  // All routes here...
  .get("/health", ...)
  .get("/products", ...)
  // etc
```

### Phase 7: Update All API Calls
**Files to update:**
All components making API calls:
- `src/App.tsx` - Products, initiatives, requirements, workflows, slices, decisions
- `src/components/requirement-sheet.tsx` - Create/update requirements
- `src/pages/ProductSelection.tsx` - Products list
- Any other components with `fetch()` calls

**Checklist of calls to migrate:**
- [ ] GET /api/products
- [ ] POST /api/products
- [ ] GET /api/products/:productId
- [ ] GET /api/products/:productId/initiatives
- [ ] POST /api/products/:productId/initiatives
- [ ] GET /api/initiatives/:initiativeId/brief
- [ ] GET /api/products/:productId/requirements
- [ ] POST /api/products/:productId/requirements
- [ ] GET /api/initiatives/:initiativeId/workflows
- [ ] GET /api/initiatives/:initiativeId/slices
- [ ] GET /api/initiatives/:initiativeId/decisions

### Phase 8: Remove Old Code
**Files to modify:**
- `web/server/index.ts`

**Remove:**
- Old `routes` object
- `errorResponse()` helper (moved to Hono middleware)
- Drizzle imports (moved to `api.ts`)
- Service imports (moved to `api.ts`)

---

## Implementation Steps (Order)

### Step 1: Install Hono ✅
```bash
cd /path/to/product-repo/web
bun add hono
```

### Step 2: Create API Server ✅
- Create `server/api.ts`
- Migrate all routes to Hono chain
- Export `ApiType`
- Ensure ALL routes in ONE chain

### Step 3: Update Server Entry ✅
- Modify `server/index.ts`
- Mount Hono in `fetch(req)`
- Keep SPA fallback

### Step 4: Type-Check Server ✅
```bash
bun run type-check
```

### Step 5: Create RPC Client ✅
- Create `src/lib/api.ts`
- Import `ApiType`
- Export typed client

### Step 6: Migrate One Endpoint First ✅
- Pick simple endpoint (e.g., GET /api/products)
- Update in `App.tsx`
- Test that it works
- Verify types are inferred

### Step 7: Migrate All Other Endpoints ✅
- Go through checklist above
- Update all `fetch()` calls to RPC client
- Test each one

### Step 8: Add Error Handling ✅
- Add `.onError()` middleware to Hono
- Update client error handling

### Step 9: Clean Up ✅
- Remove old server code
- Remove unused imports
- Final type-check

### Step 10: Testing ✅
- Test all CRUD operations
- Test error cases
- Test type inference
- Verify no runtime errors

---

## Key Technical Details

### Hono Route Chaining (CRITICAL)
```typescript
// ✅ CORRECT - All in one chain
const api = new Hono()
  .get("/a", (c) => c.json({ a: 1 }))
  .get("/b", (c) => c.json({ b: 2 }))
  .post("/c", (c) => c.json({ c: 3 }));

export type ApiType = typeof api; // ✅ Full type inference

// ❌ WRONG - Separate chains
const routeA = new Hono().get("/a", ...);
const routeB = new Hono().get("/b", ...);
const api = new Hono().route("/", routeA).route("/", routeB);
export type ApiType = typeof api; // ❌ Type inference broken!
```

### Client RPC Patterns
```typescript
import { api } from "@/lib/api";

// Simple GET
const res = await api.health.$get();

// GET with params
const res = await api.products[":productId"].$get({
  param: { productId: "123" }
});

// POST with body
const res = await api.products.$post({
  json: { name: "Product", slug: "product" }
});

// POST with params and body
const res = await api.products[":productId"].requirements.$post({
  param: { productId: "123" },
  json: { key: "FR-1", kind: "FR", statement: "..." }
});

// Handle response
if (res.ok) {
  const data = await res.json(); // ✅ Fully typed!
  console.log(data);
} else {
  console.error("Error:", res.status);
}
```

### Error Handling Pattern
```typescript
try {
  const res = await api.products.$get();

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Request failed");
  }

  const data = await res.json();
  return data;
} catch (err) {
  console.error("API error:", err);
  throw err;
}
```

---

## Benefits After Migration

### Type Safety
- ✅ End-to-end type inference from server to client
- ✅ Catch typos at compile time
- ✅ Auto-complete for all routes
- ✅ Response types automatically inferred

### Developer Experience
- ✅ No manual URL strings
- ✅ No manual type definitions for responses
- ✅ IntelliSense shows all available routes
- ✅ Refactoring is safer (rename detection)

### Code Quality
- ✅ Centralized error handling
- ✅ Less boilerplate
- ✅ Consistent API patterns
- ✅ Easier to maintain

### Performance
- ✅ Hono is extremely fast (faster than Express)
- ✅ Smaller bundle size
- ✅ Native Bun compatibility

---

## Testing Checklist

After migration, verify:
- [ ] All GET endpoints return correct data
- [ ] All POST endpoints create/update correctly
- [ ] Type inference works in IDE
- [ ] Error responses are handled properly
- [ ] No runtime errors in browser console
- [ ] All CRUD operations work end-to-end
- [ ] Type-check passes: `bun run type-check`
- [ ] Development server runs: `bun run dev`

---

## Rollback Plan

If issues arise:
1. Keep old `server/index.ts` in git history
2. Can revert by:
   - Restoring old server code
   - Removing Hono imports
   - Restoring direct `fetch()` calls
3. Hono can be removed: `bun remove hono`

---

## Timeline Estimate

- Phase 1 (Install): 5 min
- Phase 2 (Create API): 2-3 hours (migrate all routes)
- Phase 3 (Update server): 30 min
- Phase 4 (RPC client): 30 min
- Phase 5-7 (Migrate calls): 3-4 hours (15+ endpoints)
- Phase 8 (Error handling): 1 hour
- Phase 9 (Cleanup): 30 min
- Phase 10 (Testing): 2 hours

**Total: ~10-13 hours**

---

## Success Criteria

Migration is successful when:
1. ✅ All API routes use Hono
2. ✅ All client calls use RPC client
3. ✅ Type-check passes with no errors
4. ✅ Full type inference working in IDE
5. ✅ All features working (CRUD operations)
6. ✅ No `fetch()` calls remaining (except external APIs)
7. ✅ Error handling works consistently
8. ✅ Server starts without errors
