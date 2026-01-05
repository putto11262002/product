import type { mcpServer } from "../server.js";
import { registerProductTools } from "./product.js";
import { registerDecisionTools } from "./decisions.js";
import { registerWorkflowTools } from "./workflows.js";
import { registerExecutionTools } from "./execution.js";
import { registerSliceTools } from "./slices.js";
import { registerReadTools } from "./read.js";
import { registerOpsTools } from "./ops.js";
import { registerBuildSheetTools } from "./buildsheets.js";

/**
 * Register all MCP tools with the server.
 *
 * This function is called during server initialization to set up all
 * available tools. Each tool module should export a `register` function
 * that takes the server instance and registers its tool handlers.
 *
 * @param server - The MCP server instance
 */
export function registerTools(server: typeof mcpServer): void {
  // Register read tools (18 tools for querying all layers of product docs)
  registerReadTools(server);

  // Register product tools
  registerProductTools(server);

  // Register decision tools
  registerDecisionTools(server);

  // Register workflow tools
  registerWorkflowTools(server);

  // Register execution tools
  registerExecutionTools(server);

  // Register slice tools
  registerSliceTools(server);

  // Register ops notes tools
  registerOpsTools(server);

  // Register build sheet tools
  registerBuildSheetTools(server);
}
