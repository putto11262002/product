# MCP Infrastructure for Product API

This directory contains the Model Context Protocol (MCP) server infrastructure that allows AI assistants to interact with the product documentation database.

## Architecture

The MCP implementation consists of the following components:

### Core Files

- **server.ts**: Simplified MCP server implementation
  - Manages tool registration and execution
  - Provides a type-safe interface for tools
  - Works directly with JSON-RPC over HTTP (no transport layer complexity)

- **route.ts**: Hono route handler for MCP endpoints
  - `POST /mcp`: JSON-RPC endpoint for tool calls
  - `GET /mcp/health`: Health check endpoint
  - Handles initialization, tool listing, and tool execution

- **utils.ts**: Shared utilities for tool implementations
  - `resolveProductId()`: Convert product slug/ID to product ID
  - `resolveInitiativeContext()`: Resolve product + initiative identifiers
  - `formatMcpError()`: Format errors for MCP responses
  - `buildToolResult()`: Build successful tool results

### Tool Registration

- **tools/index.ts**: Central tool registration point
  - Import and register all tool modules here
  - Each tool module should export a `register()` function
  - Tools are lazily registered on first request

## Usage

### Creating a New Tool

1. Create a new file in `tools/` (e.g., `tools/products.ts`)
2. Define your tool using the MCP Tool type
3. Implement the handler function
4. Export a `register()` function

Example:

```typescript
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import type { mcpServer } from "../server.js";
import { readService } from "../../lib/services.js";
import { buildToolResult, formatMcpError } from "../utils.js";

const listProductsTool: Tool = {
  name: "list_products",
  description: "List all products in the system",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Maximum number of products to return",
        default: 100,
      },
    },
  },
};

async function handleListProducts(
  params: Record<string, unknown>
): Promise<unknown> {
  const service = readService();
  const limit = (params.limit as number | undefined) ?? 100;
  const products = await service.listProducts({ limit });
  return products;
}

export function register(server: typeof mcpServer): void {
  server.registerTool(listProductsTool, handleListProducts);
}
```

3. Register in `tools/index.ts`:

```typescript
import { registerProductTools } from "./products.js";

export function registerTools(server: typeof mcpServer): void {
  registerProductTools(server);
  // ... other tools
}
```

### Testing

Use the health endpoint to verify the MCP server is running:

```bash
curl http://localhost:3000/mcp/health
```

Test tool listing:

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/list"
  }'
```

Test tool execution:

```bash
curl -X POST http://localhost:3000/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
      "name": "list_products",
      "arguments": {
        "limit": 10
      }
    }
  }'
```

## JSON-RPC Protocol

The MCP server implements JSON-RPC 2.0 over HTTP:

### Initialize
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize"
}
```

### List Tools
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "tools/list"
}
```

### Call Tool
```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "tool_name",
    "arguments": {
      "param1": "value1"
    }
  }
}
```

## Error Handling

The infrastructure includes comprehensive error handling:

- Service errors are mapped to MCP error codes
- All errors include descriptive messages
- Tool execution errors are caught and formatted properly

Error codes:
- `-32001`: NOT_FOUND
- `-32002`: CONFLICT
- `-32003`: VALIDATION
- `-32004`: INVARIANT_VIOLATION
- `-32000`: Generic error
- `-32600`: Invalid Request
- `-32601`: Method not found
- `-32602`: Invalid params

## Next Steps

Parallel agents will implement individual tool modules:
- Product tools (create, list, etc.)
- Initiative tools (Layer 1 operations)
- Workflow tools (inventory, cards)
- Slice tools (cutting, inclusions)
- Build sheet tools (stories, tasks)
- Execution tools (plans, ADRs, runs)
