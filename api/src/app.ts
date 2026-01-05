import { Hono } from "hono";
import { errorHandler } from "./middleware/error";
import { healthRoute } from "./modules/health/route";
import { productsRoute } from "./modules/products/route";
import { initiativesRoute } from "./modules/initiatives/route";
import { requirementsRoute } from "./modules/requirements/route";
import { workflowsRoute } from "./modules/workflows/route";
import { slicesRoute } from "./modules/slices/route";
import { buildsheetsRoute } from "./modules/buildsheets/route";
import { opsRoute } from "./modules/ops/route";
import { executionRoute } from "./modules/execution/route";
import { mcpRoute } from "./mcp/route";

/**
 * Main Hono application.
 * All routes must be chained in ONE expression for type inference to work.
 */
export const app = new Hono()
  .onError(errorHandler)
  .route("/health", healthRoute)
  .route("/products", productsRoute)
  .route("/initiatives", initiativesRoute)
  .route("/requirements", requirementsRoute)
  .route("/workflows", workflowsRoute)
  .route("/slices", slicesRoute)
  .route("/buildsheets", buildsheetsRoute)
  .route("/ops", opsRoute)
  .route("/execution", executionRoute)
  .route("/mcp", mcpRoute);

/**
 * Export the app type for RPC client type inference.
 */
export type AppType = typeof app;
