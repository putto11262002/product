import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { workflowService } from "../../lib/services.js";
import { resolveInitiativeContext, buildToolResult, formatMcpError } from "../utils.js";
import { ServiceError } from "../../services/errors.js";

/**
 * MCP tools for workflow management.
 *
 * These tools enable creating, updating, and publishing workflow inventory
 * items (W-*) and versioned workflow cards (W*) for product documentation.
 */

export const workflowTools: Tool[] = [
  {
    name: "upsert_workflow",
    description:
      "Create or update a workflow inventory item (W-*). Use this to define user journeys or system processes that requirements map to. Workflows belong to an initiative and can have linked FR/NFR keys.",
    inputSchema: {
      type: "object",
      properties: {
        productIdentifier: {
          type: "string",
          description: "Product slug or UUID",
        },
        initiativeIdentifier: {
          type: "string",
          description: "Initiative key or UUID",
        },
        workflow: {
          type: "object",
          description: "Workflow data to create or update",
          properties: {
            key: {
              type: "string",
              description: "Workflow key (e.g., 'W-1', 'W-2'). Must be unique within the initiative.",
              minLength: 1,
              maxLength: 200,
            },
            name: {
              type: "string",
              description: "Display name for the workflow",
              minLength: 1,
              maxLength: 500,
            },
            primaryRole: {
              type: "string",
              description: "Primary user role for this workflow (e.g., 'End User', 'Admin')",
              minLength: 1,
              maxLength: 500,
            },
            goal: {
              type: "string",
              description: "What the user is trying to accomplish in this workflow",
              minLength: 1,
              maxLength: 20000,
            },
            tier: {
              type: "string",
              description: "Workflow tier or priority level",
              minLength: 1,
              maxLength: 200,
            },
            maturityTarget: {
              type: "string",
              description: "Target maturity level for this workflow",
              minLength: 1,
              maxLength: 200,
            },
            owner: {
              type: "string",
              description: "Owner or team responsible for this workflow",
              minLength: 1,
              maxLength: 200,
            },
            status: {
              type: "string",
              description: "Workflow status",
              enum: ["stub", "active", "shipped", "deprecated"],
              default: "stub",
            },
            notes: {
              type: "array",
              description: "Additional notes about the workflow",
              items: {
                oneOf: [
                  { type: "string", minLength: 1 },
                  {
                    type: "object",
                    properties: {
                      id: { type: "string", minLength: 1 },
                      text: { type: "string", minLength: 1 },
                      severity: {
                        type: "string",
                        enum: ["low", "medium", "high"],
                      },
                      kind: { type: "string", minLength: 1 },
                    },
                    required: ["text"],
                  },
                ],
              },
              default: [],
            },
            linkedFrNfr: {
              type: "array",
              description: "Array of requirement keys (FR-* or NFR-*) that this workflow implements",
              items: { type: "string", minLength: 1 },
              default: [],
            },
          },
          required: ["key", "name"],
        },
      },
      required: ["productIdentifier", "initiativeIdentifier", "workflow"],
    },
  },
  {
    name: "set_workflow_status",
    description:
      "Update the status of a workflow. Statuses: 'stub' (placeholder), 'active' (current work), 'shipped' (complete), 'deprecated' (no longer relevant).",
    inputSchema: {
      type: "object",
      properties: {
        workflowId: {
          type: "string",
          description: "Workflow UUID",
          format: "uuid",
        },
        status: {
          type: "string",
          description: "New workflow status",
          enum: ["stub", "active", "shipped", "deprecated"],
        },
      },
      required: ["workflowId", "status"],
    },
  },
  {
    name: "publish_workflow_card",
    description:
      "Publish a new versioned workflow card (W*) with detailed steps. Each card supersedes the previous version. Steps can have failure modes and requirement links. Step numbers must be unique within the card.",
    inputSchema: {
      type: "object",
      properties: {
        workflowId: {
          type: "string",
          description: "Workflow UUID (the W-* inventory item this card belongs to)",
          format: "uuid",
        },
        card: {
          type: "object",
          description: "Workflow card data including steps and requirements",
          properties: {
            summary: {
              type: "string",
              description: "Overall summary or description of this workflow card version",
              minLength: 1,
              maxLength: 20000,
            },
            proofNotes: {
              type: "array",
              description: "Notes about how to verify or test this workflow",
              items: {
                oneOf: [
                  { type: "string", minLength: 1 },
                  {
                    type: "object",
                    properties: {
                      id: { type: "string", minLength: 1 },
                      text: { type: "string", minLength: 1 },
                      severity: {
                        type: "string",
                        enum: ["low", "medium", "high"],
                      },
                      kind: { type: "string", minLength: 1 },
                    },
                    required: ["text"],
                  },
                ],
              },
              default: [],
            },
            workflowRequirementKeys: {
              type: "array",
              description: "Requirement keys that apply to the entire workflow",
              items: { type: "string", minLength: 1 },
              default: [],
            },
            steps: {
              type: "array",
              description: "Ordered workflow steps. Each step must have a unique stepNumber.",
              items: {
                type: "object",
                properties: {
                  stepNumber: {
                    type: "integer",
                    description: "Unique step number (used for ordering). Must be unique within the card.",
                    minimum: 1,
                  },
                  title: {
                    type: "string",
                    description: "Step title or summary",
                    minLength: 1,
                    maxLength: 500,
                  },
                  description: {
                    type: "string",
                    description: "Detailed description of what happens in this step",
                    minLength: 1,
                    maxLength: 20000,
                  },
                  proofNotes: {
                    type: "array",
                    description: "Notes about verifying or testing this step",
                    items: {
                      oneOf: [
                        { type: "string", minLength: 1 },
                        {
                          type: "object",
                          properties: {
                            id: { type: "string", minLength: 1 },
                            text: { type: "string", minLength: 1 },
                            severity: {
                              type: "string",
                              enum: ["low", "medium", "high"],
                            },
                            kind: { type: "string", minLength: 1 },
                          },
                          required: ["text"],
                        },
                      ],
                    },
                    default: [],
                  },
                  requirementKeys: {
                    type: "array",
                    description: "Requirement keys that apply to this specific step",
                    items: { type: "string", minLength: 1 },
                    default: [],
                  },
                  failures: {
                    type: "array",
                    description: "Possible failure modes for this step (happy path, sad path, edge cases)",
                    items: {
                      type: "object",
                      properties: {
                        type: {
                          type: "string",
                          description: "Type of failure",
                          enum: [
                            "permission_denied",
                            "validation_failed",
                            "conflict",
                            "unavailable",
                            "partial_completion",
                            "other",
                          ],
                        },
                        behavior: {
                          type: "string",
                          description: "Description of what happens when this failure occurs",
                          minLength: 1,
                          maxLength: 20000,
                        },
                        sortOrder: {
                          type: "integer",
                          description: "Order for displaying failures within this step",
                          minimum: 0,
                          default: 0,
                        },
                      },
                      required: ["type", "behavior"],
                    },
                    default: [],
                  },
                },
                required: ["stepNumber", "title"],
              },
            },
          },
          required: ["steps"],
        },
      },
      required: ["workflowId", "card"],
    },
  },
];

/**
 * Handle workflow tool execution.
 */
export async function handleWorkflowTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    switch (name) {
      case "upsert_workflow": {
        const { initiativeId } = await resolveInitiativeContext(
          args.productIdentifier as string,
          args.initiativeIdentifier as string
        );
        const result = await workflowService().upsertWorkflow({
          initiativeId,
          workflow: args.workflow as any,
        });
        return result;
      }

      case "set_workflow_status": {
        await workflowService().setWorkflowStatus({
          workflowId: args.workflowId as string,
          status: args.status as any,
        });
        return { success: true };
      }

      case "publish_workflow_card": {
        const result = await workflowService().publishWorkflowCard({
          workflowId: args.workflowId as string,
          card: args.card as any,
        });
        return result;
      }

      default:
        throw new Error(`Unknown workflow tool: ${name}`);
    }
  } catch (error) {
    if (error instanceof ServiceError) {
      throw error;
    }
    throw new Error(`Workflow tool error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Register workflow tools with the MCP server.
 */
export function registerWorkflowTools(
  server: { registerTool: (definition: Tool, handler: any) => void }
): void {
  for (const tool of workflowTools) {
    server.registerTool(tool, (args: Record<string, unknown>) =>
      handleWorkflowTool(tool.name, args)
    );
  }
}
