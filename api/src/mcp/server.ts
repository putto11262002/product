import type { Tool } from "@modelcontextprotocol/sdk/types.js";

/**
 * MCP Server for product-docs.
 *
 * This is a simplified MCP server implementation that works directly with
 * JSON-RPC over HTTP, without using the SDK's transport layer.
 */

export interface ToolHandler {
  (params: Record<string, unknown>): Promise<unknown>;
}

class McpServer {
  private tools: Map<string, { definition: Tool; handler: ToolHandler }> =
    new Map();

  /**
   * Register a tool with its definition and handler.
   */
  registerTool(definition: Tool, handler: ToolHandler): void {
    this.tools.set(definition.name, { definition, handler });
  }

  /**
   * Get all registered tool definitions.
   */
  listTools(): Tool[] {
    return Array.from(this.tools.values()).map((t) => t.definition);
  }

  /**
   * Execute a tool by name.
   */
  async executeTool(
    name: string,
    params: Record<string, unknown>
  ): Promise<unknown> {
    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Unknown tool: ${name}`);
    }
    return tool.handler(params);
  }

  /**
   * Check if a tool exists.
   */
  hasTool(name: string): boolean {
    return this.tools.has(name);
  }
}

/**
 * Singleton instance of the MCP server.
 */
export const mcpServer = new McpServer();
