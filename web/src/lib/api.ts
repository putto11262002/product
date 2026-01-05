import { hc } from "hono/client";
import type { ApiType } from "../../server/api";

// Create the RPC client with full type inference
// Note: basePath "/api" is already included in ApiType
export const client = hc<ApiType>("");
