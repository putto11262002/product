import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { buildSheetService } from "../../lib/services.js";
import { buildToolResult, formatMcpError } from "../utils.js";

/**
 * MCP tools for BuildSheet (Layer 3) operations.
 *
 * Build sheets contain implementation stories and tasks for a slice.
 * Each slice has at most one build sheet (1:1 relationship).
 */

export const buildSheetTools: Tool[] = [
  {
    name: "init_build_sheet",
    description:
      "Initialize a build sheet (Layer 3) for a slice. Build sheets contain implementation stories and tasks. Safe to call multiple times - returns existing build sheet if already created.",
    inputSchema: {
      type: "object",
      properties: {
        sliceId: {
          type: "string",
          description: "The slice ID (UUID) to initialize a build sheet for",
        },
      },
      required: ["sliceId"],
    },
  },
  {
    name: "set_build_sheet_meta",
    description:
      "Set the decision bullets and risks for a build sheet. Use this to document key decisions made during planning and known risks to track.",
    inputSchema: {
      type: "object",
      properties: {
        sliceId: {
          type: "string",
          description: "The slice ID (UUID)",
        },
        decisionBullets: {
          type: "array",
          description: "Key decisions made during planning",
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
          default: [],
        },
        risks: {
          type: "array",
          description: "Known risks to track",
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
          default: [],
        },
      },
      required: ["sliceId"],
    },
  },
  {
    name: "set_build_sheet_stories",
    description:
      "Atomically replace all stories in a build sheet. Each story can have: title, description, acceptance criteria, linked requirements, linked workflow steps, and categorized tasks. This is the main 'backlog sync' operation. IMPORTANT: Each story must have a unique sortOrder. Task categories help organize implementation work (ux, contract, data, backend, frontend, tests, telemetry, rollout).",
    inputSchema: {
      type: "object",
      properties: {
        sliceId: {
          type: "string",
          description: "The slice ID (UUID)",
        },
        stories: {
          type: "array",
          description: "Array of stories to set (replaces all existing stories)",
          items: {
            type: "object",
            properties: {
              key: {
                type: "string",
                description: "Optional story key/identifier (e.g., JIRA-123)",
              },
              title: {
                type: "string",
                description: "Story title (max 500 chars)",
              },
              description: {
                type: "string",
                description: "Story description (max 20,000 chars)",
              },
              acceptanceCriteria: {
                description:
                  "Acceptance criteria (can be string, array, or structured object)",
              },
              sortOrder: {
                type: "number",
                description:
                  "Sort order for the story (must be unique across all stories)",
              },
              requirementKeys: {
                type: "array",
                description:
                  "Array of requirement keys (FR-*, NFR-*) this story implements",
                items: { type: "string" },
                default: [],
              },
              workflowStepIds: {
                type: "array",
                description:
                  "Array of workflow step IDs (UUIDs) this story covers",
                items: { type: "string" },
                default: [],
              },
              tasks: {
                type: "array",
                description: "Categorized implementation tasks for this story",
                items: {
                  type: "object",
                  properties: {
                    category: {
                      type: "string",
                      enum: [
                        "ux",
                        "contract",
                        "data",
                        "backend",
                        "frontend",
                        "tests",
                        "telemetry",
                        "rollout",
                      ],
                      description: "Task category for organizing work",
                    },
                    title: {
                      type: "string",
                      description: "Task title (max 500 chars)",
                    },
                    status: {
                      type: "string",
                      enum: ["todo", "in_progress", "done", "cancelled"],
                      description: "Task status",
                      default: "todo",
                    },
                    sortOrder: {
                      type: "number",
                      description: "Sort order within the story",
                      default: 0,
                    },
                  },
                  required: ["category", "title"],
                },
                default: [],
              },
            },
            required: ["title", "sortOrder"],
          },
          default: [],
        },
      },
      required: ["sliceId"],
    },
  },
];

/**
 * Handle BuildSheet tool execution.
 */
export async function handleBuildSheetTool(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: "text"; text: string }> } | { code: number; message: string; data?: unknown }> {
  try {
    switch (name) {
      case "init_build_sheet": {
        const result = await buildSheetService().initBuildSheet({
          sliceId: args.sliceId as string,
        });
        return buildToolResult(result);
      }

      case "set_build_sheet_meta": {
        await buildSheetService().setBuildSheetMeta({
          sliceId: args.sliceId as string,
          decisionBullets: (args.decisionBullets as any[]) ?? [],
          risks: (args.risks as any[]) ?? [],
        });
        return buildToolResult({ success: true });
      }

      case "set_build_sheet_stories": {
        const result = await buildSheetService().setBuildSheetStories({
          sliceId: args.sliceId as string,
          stories: (args.stories as any[]) ?? [],
        });
        return buildToolResult(result);
      }

      default:
        throw new Error(`Unknown buildsheet tool: ${name}`);
    }
  } catch (error) {
    return formatMcpError(error);
  }
}

/**
 * Register BuildSheet tools with the MCP server.
 */
export function registerBuildSheetTools(
  server: { registerTool: (definition: Tool, handler: any) => void }
): void {
  for (const tool of buildSheetTools) {
    server.registerTool(tool, (args: Record<string, unknown>) =>
      handleBuildSheetTool(tool.name, args)
    );
  }
}
