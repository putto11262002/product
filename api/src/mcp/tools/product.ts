import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { productService } from "../../lib/services.js";
import { resolveProductId, buildToolResult, formatMcpError } from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * Product MCP Tools
 *
 * These tools provide write operations for creating products, initializing
 * initiatives, setting outcomes, managing requirements, and setting targeting.
 *
 * All tools follow the pattern:
 * 1. Parse and validate input
 * 2. Call the corresponding service method
 * 3. Return formatted result or error
 */

const createProductTool: Tool = {
  name: "create_product",
  description:
    "Create a new product in the system. Use this when starting a new product before creating initiatives. " +
    "Requires a display name. Slug is optional and will be auto-generated from name if not provided. " +
    "Returns the product ID for use in subsequent operations.",
  inputSchema: {
    type: "object",
    properties: {
      slug: {
        type: "string",
        description:
          "Optional unique product slug (lowercase, hyphenated, e.g., 'my-product'). If not provided, will be auto-generated from name. Must be 1-200 characters.",
      },
      name: {
        type: "string",
        description: "Product display name. Must be 1-500 characters.",
      },
    },
    required: ["name"],
  },
};

const initInitiativeTool: Tool = {
  name: "init_initiative",
  description:
    "Initialize a new initiative with its product brief. Use this to create an initiative (like 'v0', 'v1') " +
    "with its foundational brief fields (problem statement, scope, constraints, etc.). " +
    "The initiative key must be unique within the product. Returns initiative and brief IDs.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description:
          "Product UUID. Either this or productSlug must be provided.",
      },
      productSlug: {
        type: "string",
        description:
          "Product slug (alternative to productId). Either this or productId must be provided.",
      },
      initiative: {
        type: "object",
        properties: {
          key: {
            type: "string",
            description:
              "Unique initiative key within the product (e.g., 'v0', 'v1'). Must be 1-200 characters.",
          },
          name: {
            type: "string",
            description:
              "Initiative display name. Must be 1-500 characters.",
          },
          status: {
            type: "string",
            enum: ["planned", "active", "shipped", "archived"],
            description:
              "Initiative status. Defaults to 'planned' if not provided.",
          },
        },
        required: ["key", "name"],
      },
      brief: {
        type: "object",
        properties: {
          status: {
            type: "string",
            enum: ["draft", "active", "locked", "deprecated"],
            description:
              "Brief status. Defaults to 'draft' if not provided.",
          },
          problemStatement: {
            type: "string",
            description:
              "Problem statement (max 20,000 characters). Optional.",
          },
          targetRoles: {
            type: "array",
            description:
              "Array of target roles. Each can be a string or an object with {name, id}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    name: { type: "string" },
                  },
                },
              ],
            },
          },
          scopeIn: {
            type: "array",
            description:
              "In-scope items. Each can be a string or an object with {text, id}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          scopeOut: {
            type: "array",
            description:
              "Out-of-scope items. Each can be a string or an object with {text, id}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          constraints: {
            type: "array",
            description:
              "Constraints. Each can be a string or an object with {text, id, severity, kind}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                    kind: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          assumptions: {
            type: "array",
            description:
              "Assumptions. Each can be a string or an object with {text, id, severity, kind}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                    kind: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          dependencies: {
            type: "array",
            description:
              "Dependencies. Each can be a string or an object with {text, id, severity, kind}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                    kind: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          risks: {
            type: "array",
            description:
              "Risks. Each can be a string or an object with {text, id, severity, kind}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                    kind: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
          blockers: {
            type: "array",
            description:
              "Blockers. Each can be a string or an object with {text, id, severity, kind}. Defaults to empty array.",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    text: { type: "string" },
                    severity: {
                      type: "string",
                      enum: ["low", "medium", "high"],
                    },
                    kind: { type: "string" },
                  },
                  required: ["text"],
                },
              ],
            },
          },
        },
      },
    },
    required: ["initiative", "brief"],
  },
};

const setOutcomesTool: Tool = {
  name: "set_outcomes",
  description:
    "Replace all outcomes for an initiative (Layer 1). This is a destructive operation that deletes existing outcomes " +
    "and replaces them with the provided set. Each outcome includes a key (like 'O-1'), title, optional description, " +
    "sort order, and success/guardrail signals. Use this to define measurable outcomes for the initiative. " +
    "Returns the count of outcomes replaced.",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID whose outcomes to replace.",
      },
      outcomes: {
        type: "array",
        description:
          "Array of outcomes. Empty array will clear all outcomes.",
        items: {
          type: "object",
          properties: {
            key: {
              type: "string",
              description:
                "Unique outcome key (e.g., 'O-1', 'O-2'). Must be 1-200 characters.",
            },
            title: {
              type: "string",
              description: "Outcome title. Must be 1-500 characters.",
            },
            description: {
              type: "string",
              description:
                "Detailed outcome description (max 20,000 characters). Optional.",
            },
            sortOrder: {
              type: "number",
              description:
                "Sort order for display (non-negative integer). Defaults to 0.",
            },
            successSignals: {
              type: "array",
              description:
                "Success signals. Each can be a string or an object with {type, name, description, query, link}. Defaults to empty array.",
              items: {
                oneOf: [
                  { type: "string" },
                  {
                    type: "object",
                    properties: {
                      type: {
                        type: "string",
                        enum: ["metric", "event", "log", "dashboard", "note"],
                      },
                      name: { type: "string" },
                      description: { type: "string" },
                      query: { type: "string" },
                      link: { type: "string" },
                    },
                    required: ["type"],
                  },
                ],
              },
            },
            guardrailSignals: {
              type: "array",
              description:
                "Guardrail signals. Each can be a string or an object with {type, name, description, query, link}. Defaults to empty array.",
              items: {
                oneOf: [
                  { type: "string" },
                  {
                    type: "object",
                    properties: {
                      type: {
                        type: "string",
                        enum: ["metric", "event", "log", "dashboard", "note"],
                      },
                      name: { type: "string" },
                      description: { type: "string" },
                      query: { type: "string" },
                      link: { type: "string" },
                    },
                    required: ["type"],
                  },
                ],
              },
            },
          },
          required: ["key", "title"],
        },
      },
    },
    required: ["initiativeId", "outcomes"],
  },
};

const upsertRequirementTool: Tool = {
  name: "upsert_requirement",
  description:
    "Create or update a stable requirement (FR-*/NFR-*) for a product. Requirements are stable, product-scoped entities " +
    "that persist across initiatives. Use this to define functional (FR) or non-functional (NFR) requirements. " +
    "If a requirement with the same key exists, it will be updated. NFRs cannot have failure modes. " +
    "Returns the requirement ID.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description:
          "Product UUID. Either this or productSlug must be provided.",
      },
      productSlug: {
        type: "string",
        description:
          "Product slug (alternative to productId). Either this or productId must be provided.",
      },
      requirement: {
        type: "object",
        properties: {
          key: {
            type: "string",
            description:
              "Unique requirement key within product (e.g., 'FR-1', 'NFR-2'). Must be 1-200 characters.",
          },
          kind: {
            type: "string",
            enum: ["FR", "NFR"],
            description:
              "Requirement kind. 'FR' for functional, 'NFR' for non-functional.",
          },
          statement: {
            type: "string",
            description:
              "Requirement statement (max 20,000 characters).",
          },
          proofHook: {
            description:
              "Proof hook data (flexible JSON). Defaults to empty object.",
          },
          failureModes: {
            type: "array",
            description:
              "Failure modes (only for FR requirements). NFRs cannot have failure modes. Defaults to empty array.",
            items: {},
          },
          deprecatedAt: {
            type: "string",
            description:
              "ISO date string when requirement was deprecated. Optional.",
          },
        },
        required: ["key", "kind", "statement"],
      },
    },
    required: ["requirement"],
  },
};

const setInitiativeRequirementTargetsTool: Tool = {
  name: "set_initiative_requirement_targets",
  description:
    "Set which requirements are included/deferred/out_of_scope for an initiative (Layer 1 targeting). " +
    "This is a destructive operation that replaces all targeting for the initiative. " +
    "Each target can reference a requirement by ID or key (provide exactly one). " +
    "All requirements must belong to the initiative's product. " +
    "Returns the count of targets upserted.",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID whose targeting to set.",
      },
      targets: {
        type: "array",
        description:
          "Array of requirement targets. Empty array will clear all targeting.",
        items: {
          type: "object",
          properties: {
            requirementId: {
              type: "string",
              description:
                "Requirement UUID. Provide exactly one of requirementId or requirementKey.",
            },
            requirementKey: {
              type: "string",
              description:
                "Requirement key (e.g., 'FR-1'). Provide exactly one of requirementId or requirementKey.",
            },
            disposition: {
              type: "string",
              enum: ["included", "deferred", "out_of_scope"],
              description:
                "Target disposition. Defaults to 'included' if not provided.",
            },
            notes: {
              type: "string",
              description:
                "Optional targeting notes (max 4,000 characters).",
            },
          },
        },
      },
    },
    required: ["initiativeId", "targets"],
  },
};

/**
 * Handle execution of product tools.
 */
async function handleProductTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const service = productService();

    switch (name) {
      case "create_product": {
        const result = await service.createProduct(args as any);
        return buildToolResult(result);
      }

      case "init_initiative": {
        // Resolve productId if productSlug is provided
        const { productId } = await resolveProductId(args as any);

        const result = await service.initInitiative({
          ...(args as any),
          productId,
        });
        return buildToolResult(result);
      }

      case "set_outcomes": {
        const result = await service.setOutcomes(args as any);
        return buildToolResult(result);
      }

      case "upsert_requirement": {
        // Resolve productId if productSlug is provided
        const { productId } = await resolveProductId(args as any);

        const result = await service.upsertRequirement({
          ...(args as any),
          productId,
        });
        return buildToolResult(result);
      }

      case "set_initiative_requirement_targets": {
        const result = await service.setInitiativeRequirementTargets(args as any);
        return buildToolResult(result);
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return formatMcpError(error);
  }
}

/**
 * Register all product tools with the MCP server.
 */
export function registerProductTools(server: typeof mcpServer): void {
  const tools = [
    createProductTool,
    initInitiativeTool,
    setOutcomesTool,
    upsertRequirementTool,
    setInitiativeRequirementTargetsTool,
  ];

  for (const tool of tools) {
    server.registerTool(tool, (args) => handleProductTool(tool.name, args));
  }
}
