import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { sliceService } from "../../lib/services.js";
import {
  resolveInitiativeContext,
  buildToolResult,
  formatMcpError,
} from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * MCP tools for managing slice cards (S-*).
 *
 * Slices are vertical shipping contracts that bundle requirements and workflow
 * steps into deployable units. They are created after workflows are defined
 * and serve as the foundation for execution planning.
 */

/**
 * Tool: upsert_slice
 *
 * Creates or updates a slice card (S-*) within an initiative.
 * Uses (initiativeId, key) uniqueness - same key will update the existing slice.
 *
 * Key validation rules:
 * - Slice key must be unique within the initiative
 * - All nested structures (includedSummary, backendScope, etc.) are JSONB fields
 * - Status defaults to "planned" if not provided
 */
const upsertSliceTool: Tool = {
  name: "upsert_slice",
  description:
    "Create or update a slice card (S-*). Slices are vertical shipping contracts that bundle requirements and workflow steps into a deployable unit. Use this after defining workflows to cut shippable slices. The slice key must be unique within the initiative (e.g., 'S-1', 'S-2'). If a slice with this key already exists, it will be updated.",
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
      slice: {
        type: "object",
        description: "Slice card data",
        properties: {
          key: {
            type: "string",
            description:
              "Slice key (e.g., 'S-1', 'S-2'). Must be unique within the initiative.",
          },
          status: {
            type: "string",
            enum: ["planned", "active", "shipped", "deprecated"],
            description:
              "Slice status. Defaults to 'planned'. Use 'active' for in-progress work, 'shipped' for deployed, 'deprecated' for replaced.",
          },
          maturityTag: {
            type: "string",
            description:
              "Optional maturity indicator (e.g., 'MVP', 'Beta', 'GA')",
          },
          demo: {
            type: "string",
            description:
              "Optional demo script or walkthrough narrative (max 20,000 chars)",
          },
          includedSummary: {
            type: "object",
            description:
              "Structured summary of what's included in this slice (JSONB)",
          },
          backendScope: {
            type: "object",
            description: "Backend implementation scope details (JSONB)",
          },
          dataScope: {
            type: "object",
            description:
              "Data model and migration scope details (JSONB)",
          },
          integrations: {
            type: "object",
            description: "External integrations and dependencies (JSONB)",
          },
          observability: {
            type: "object",
            description:
              "Monitoring, logging, and alerting scope (JSONB)",
          },
          rollout: {
            type: "object",
            description: "Deployment and rollout strategy (JSONB)",
          },
          rollback: {
            type: "object",
            description: "Rollback procedures and safeguards (JSONB)",
          },
          exclusions: {
            type: "array",
            description:
              "List of explicitly excluded items or scenarios",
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
          dod: {
            type: "array",
            description: "Definition of Done checklist items",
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
        required: ["key"],
      },
    },
    required: ["productIdentifier", "initiativeIdentifier", "slice"],
  },
};

/**
 * Tool: set_slice_status
 *
 * Updates the status of an existing slice.
 * Statuses track the slice lifecycle from planning through deployment.
 */
const setSliceStatusTool: Tool = {
  name: "set_slice_status",
  description:
    "Update the status of a slice. Statuses: 'planned' (future work), 'active' (in progress), 'shipped' (deployed), 'deprecated' (replaced). Use this to track slice lifecycle and coordinate deployment workflows.",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "UUID of the slice to update",
      },
      status: {
        type: "string",
        enum: ["planned", "active", "shipped", "deprecated"],
        description:
          "New status: 'planned' for future work, 'active' for in-progress, 'shipped' for deployed, 'deprecated' for replaced slices",
      },
    },
    required: ["sliceId", "status"],
  },
};

/**
 * Tool: set_slice_inclusions
 *
 * Atomically replaces all requirement and workflow step inclusions for a slice.
 * This is the mapping layer that connects abstract requirements to concrete workflows.
 *
 * Validation rules:
 * - Requirement keys must exist in the slice's product
 * - Workflow step IDs must exist in workflows within the same initiative
 * - No duplicates allowed in either array
 * - Operation is atomic - all or nothing
 */
const setSliceInclusionsTool: Tool = {
  name: "set_slice_inclusions",
  description:
    "Atomically set which requirements (FR-*/NFR-*) and workflow steps are included in this slice. This replaces all previous inclusions. Requirements must exist in the product; workflow steps must exist in the initiative's workflows. Use this to define the exact scope of what ships in each slice. No duplicates allowed.",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "UUID of the slice to update",
      },
      requirementKeys: {
        type: "array",
        items: { type: "string" },
        description:
          "Array of requirement keys (e.g., ['FR-1', 'FR-2', 'NFR-1']). Must exist in the slice's product. Replaces all previous requirement inclusions.",
      },
      workflowStepIds: {
        type: "array",
        items: { type: "string" },
        description:
          "Array of workflow step UUIDs. Must exist in workflows within the same initiative. Replaces all previous workflow step inclusions.",
      },
    },
    required: ["sliceId"],
  },
};

/**
 * Handle execution of slice tools.
 */
async function handleSliceTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  switch (name) {
    case "upsert_slice": {
      // Resolve context to get initiativeId
      const { initiativeId } = await resolveInitiativeContext(
        args.productIdentifier as string,
        args.initiativeIdentifier as string
      );

      // Call service
      const result = await sliceService().upsertSlice({
        initiativeId,
        slice: args.slice as any,
      });

      return result;
    }

    case "set_slice_status": {
      await sliceService().setSliceStatus({
        sliceId: args.sliceId as string,
        status: args.status as any,
      });

      return { success: true, sliceId: args.sliceId };
    }

    case "set_slice_inclusions": {
      const result = await sliceService().setSliceInclusions({
        sliceId: args.sliceId as string,
        requirementKeys: (args.requirementKeys as string[]) ?? [],
        workflowStepIds: (args.workflowStepIds as string[]) ?? [],
      });

      return {
        success: true,
        sliceId: args.sliceId,
        ...result,
      };
    }

    default:
      throw new Error(`Unknown slice tool: ${name}`);
  }
}

/**
 * Register all slice tools with the MCP server.
 */
export function registerSliceTools(server: typeof mcpServer): void {
  const tools = [upsertSliceTool, setSliceStatusTool, setSliceInclusionsTool];

  for (const tool of tools) {
    server.registerTool(tool, async (args: Record<string, unknown>) => {
      try {
        return await handleSliceTool(tool.name, args);
      } catch (error) {
        throw error; // Let the route handler format the error
      }
    });
  }
}
