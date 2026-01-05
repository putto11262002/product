import { Hono } from "hono";
import type {
  JSONRPCRequest,
  JSONRPCResponse,
} from "@modelcontextprotocol/sdk/types.js";
import { mcpServer } from "./server.js";
import { registerTools } from "./tools/index.js";
import { formatMcpError, buildToolResult } from "./utils.js";

/**
 * MCP Streamable HTTP Transport Route Handler
 *
 * Implements the MCP Streamable HTTP transport specification (2025-03-26):
 * - POST: Send JSON-RPC messages (requests, notifications)
 * - GET: SSE stream for server-initiated messages
 * - DELETE: Terminate session
 *
 * Session management via Mcp-Session-Id header.
 */

const PROTOCOL_VERSION = "2025-03-26";
const SUPPORTED_VERSIONS = ["2025-03-26", "2024-11-05"];

// Initialize tools once
let toolsRegistered = false;

function ensureToolsRegistered() {
  if (!toolsRegistered) {
    registerTools(mcpServer);
    toolsRegistered = true;
  }
}

// Generate a unique session ID
function generateSessionId(): string {
  return crypto.randomUUID();
}

// Simple session store (in production, use Redis or similar)
const sessions = new Set<string>();

/**
 * JSON response helper with proper headers
 */
function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...extraHeaders,
    },
  });
}

/**
 * JSON-RPC error response helper
 */
function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string,
  httpStatus: number = 200,
  extraHeaders?: Record<string, string>
): Response {
  return jsonResponse(
    {
      jsonrpc: "2.0",
      id,
      error: { code, message },
    },
    httpStatus,
    extraHeaders
  );
}

export const mcpRoute = new Hono()
  /**
   * POST - Handle JSON-RPC messages from MCP clients
   */
  .post("/", async (c) => {
    ensureToolsRegistered();

    try {
      // Get raw body text first
      const bodyText = await c.req.text();

      // Handle empty body - return 400 per JSON-RPC spec
      if (!bodyText || bodyText.trim() === "") {
        return jsonRpcError(null, -32600, "Request body cannot be empty", 400);
      }

      // Validate Content-Type
      const contentType = c.req.header("Content-Type");
      if (!contentType || !contentType.includes("application/json")) {
        return jsonRpcError(
          null,
          -32600,
          "Content-Type must be application/json",
          415
        );
      }

      // Parse the JSON-RPC request (can be single or array)
      let requests: JSONRPCRequest[];
      try {
        const parsed = JSON.parse(bodyText);
        requests = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return jsonRpcError(null, -32700, "Parse error: Invalid JSON", 400);
      }

      // Process each request
      const responses: JSONRPCResponse[] = [];
      let sessionId = c.req.header("Mcp-Session-Id");
      let isInitialize = false;

      for (const request of requests) {
        // Validate JSON-RPC structure
        if (!request.jsonrpc || request.jsonrpc !== "2.0" || !request.method) {
          responses.push({
            jsonrpc: "2.0",
            id: request.id ?? null,
            error: {
              code: -32600,
              message: "Invalid JSON-RPC request",
            },
          });
          continue;
        }

        // Session validation for non-initialize requests
        if (request.method !== "initialize" && sessions.size > 0) {
          if (!sessionId) {
            return jsonRpcError(
              request.id ?? null,
              -32600,
              "Missing required Mcp-Session-Id header",
              400
            );
          }

          if (!sessions.has(sessionId)) {
            return jsonRpcError(
              request.id ?? null,
              -32600,
              "Invalid or expired session",
              404
            );
          }
        }

        // Handle methods
        switch (request.method) {
          case "initialize": {
            isInitialize = true;
            // Generate new session ID for initialization
            sessionId = generateSessionId();
            sessions.add(sessionId);

            responses.push({
              jsonrpc: "2.0",
              id: request.id,
              result: {
                protocolVersion: PROTOCOL_VERSION,
                capabilities: {
                  tools: {},
                },
                serverInfo: {
                  name: "product-docs",
                  version: "1.0.0",
                },
              },
            });
            break;
          }

          case "notifications/initialized": {
            // Notification - no response needed
            break;
          }

          case "ping": {
            responses.push({
              jsonrpc: "2.0",
              id: request.id,
              result: {},
            });
            break;
          }

          case "tools/list": {
            try {
              const tools = mcpServer.listTools();
              responses.push({
                jsonrpc: "2.0",
                id: request.id,
                result: { tools },
              });
            } catch (error) {
              responses.push({
                jsonrpc: "2.0",
                id: request.id,
                error: formatMcpError(error),
              });
            }
            break;
          }

          case "tools/call": {
            try {
              const params = request.params as
                | { name: string; arguments?: Record<string, unknown> }
                | undefined;

              if (!params || !params.name) {
                responses.push({
                  jsonrpc: "2.0",
                  id: request.id,
                  error: {
                    code: -32602,
                    message: "Invalid params: missing tool name",
                  },
                });
                break;
              }

              const result = await mcpServer.executeTool(
                params.name,
                params.arguments ?? {}
              );

              responses.push({
                jsonrpc: "2.0",
                id: request.id,
                result: buildToolResult(result),
              });
            } catch (error) {
              responses.push({
                jsonrpc: "2.0",
                id: request.id,
                error: formatMcpError(error),
              });
            }
            break;
          }

          default: {
            // Check if it's a notification (no id = notification)
            if (request.id === undefined) {
              // Notifications don't get responses
              break;
            }
            responses.push({
              jsonrpc: "2.0",
              id: request.id,
              error: {
                code: -32601,
                message: `Method not found: ${request.method}`,
              },
            });
          }
        }
      }

      // If only notifications were sent (no responses needed), return 202 Accepted
      if (responses.length === 0) {
        return new Response(null, { status: 202 });
      }

      // Build response
      const responseBody = responses.length === 1 ? responses[0] : responses;

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      // Include session ID in response header for initialize
      if (isInitialize && sessionId) {
        headers["Mcp-Session-Id"] = sessionId;
      }

      return new Response(JSON.stringify(responseBody), {
        status: 200,
        headers,
      });
    } catch (error) {
      return jsonResponse(
        {
          jsonrpc: "2.0",
          id: null,
          error: formatMcpError(error),
        },
        500
      );
    }
  })

  /**
   * GET - SSE stream for server-initiated messages
   */
  .get("/", (c) => {
    ensureToolsRegistered();

    // Validate Accept header
    const accept = c.req.header("Accept");
    if (!accept || !accept.includes("text/event-stream")) {
      return jsonRpcError(
        null,
        -32600,
        "Accept header must include text/event-stream",
        406
      );
    }

    const sessionId = c.req.header("Mcp-Session-Id");

    // Validate session ID is present
    if (!sessionId) {
      return jsonRpcError(null, -32600, "Missing Mcp-Session-Id header", 400);
    }

    // Validate session exists
    if (!sessions.has(sessionId)) {
      return jsonRpcError(null, -32600, "Session not found or expired", 404);
    }

    // Return SSE stream
    return new Response(
      new ReadableStream({
        start(controller) {
          // Send initial comment to keep connection alive
          controller.enqueue(new TextEncoder().encode(": connected\n\n"));
        },
      }),
      {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      }
    );
  })

  /**
   * DELETE - Terminate session
   */
  .delete("/", (c) => {
    const sessionId = c.req.header("Mcp-Session-Id");

    if (sessionId) {
      sessions.delete(sessionId);
    }

    return new Response(null, { status: 204 });
  })

  /**
   * Health check endpoint for MCP service.
   */
  .get("/health", (c) => {
    ensureToolsRegistered();
    return c.json({
      ok: true,
      service: "product-docs-mcp",
      version: "1.0.0",
      protocolVersion: PROTOCOL_VERSION,
      toolsRegistered: toolsRegistered,
      toolCount: mcpServer.listTools().length,
      activeSessions: sessions.size,
    });
  });
