import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { opsNotesService } from "../../lib/services.js";
import {
  resolveInitiativeContext,
  buildToolResult,
  formatMcpError,
} from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * Ops Notes MCP Tools
 *
 * These tools provide Layer 4 operations for managing ops notes - an append-only
 * log of operational information for an initiative, including release notes,
 * rollout procedures, rollback plans, incident notes, and monitoring/alert
 * configurations.
 *
 * All tools follow the pattern:
 * 1. Parse and validate input
 * 2. Call the corresponding service method
 * 3. Return formatted result or error
 */

const initOpsNotesTool: Tool = {
  name: "init_ops_notes",
  description:
    "Initialize the release and ops notes container (Layer 4) for an initiative. This is idempotent - safe to call multiple times. Creates the container where ops notes will be appended. Must be called before appending ops notes.",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID (if known)",
      },
      initiativeKey: {
        type: "string",
        description:
          "Initiative key (alternative to initiativeId, requires productId or productSlug)",
      },
      productId: {
        type: "string",
        description: "Product UUID (needed if using initiativeKey)",
      },
      productSlug: {
        type: "string",
        description:
          "Product slug (alternative to productId when using initiativeKey)",
      },
    },
  },
};

const appendOpsNoteTool: Tool = {
  name: "append_ops_note",
  description:
    "Append an ops note entry to an initiative's release notes. This is append-only - entries cannot be modified or deleted. Use for: flag ramp plans, rollback procedures, dashboards/alerts, failure modes, ownership/escalation, runbooks, or general notes.",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID (if known)",
      },
      initiativeKey: {
        type: "string",
        description:
          "Initiative key (alternative to initiativeId, requires productId or productSlug)",
      },
      productId: {
        type: "string",
        description: "Product UUID (needed if using initiativeKey)",
      },
      productSlug: {
        type: "string",
        description:
          "Product slug (alternative to productId when using initiativeKey)",
      },
      entry: {
        type: "object",
        description: "The ops note entry to append",
        properties: {
          kind: {
            type: "string",
            enum: [
              "flag_ramp",
              "rollback",
              "dashboards_alerts",
              "failure_modes",
              "ownership_escalation",
              "runbook",
              "note",
            ],
            description:
              "Type of ops note: flag_ramp (feature flag rollout plan), rollback (how to roll back), dashboards_alerts (monitoring links), failure_modes (what can go wrong), ownership_escalation (who to contact), runbook (operational procedures), note (general note)",
          },
          title: {
            type: "string",
            description: "Short title for the entry (max 500 chars)",
          },
          bodyMarkdown: {
            type: "string",
            description:
              "Detailed content in Markdown format (optional, max 200k chars)",
          },
          data: {
            type: "object",
            description:
              "Arbitrary JSON data for structured information (optional)",
          },
          createdBy: {
            type: "string",
            description:
              "Who created this entry (optional, max 200 chars)",
          },
        },
        required: ["title"],
      },
    },
    required: ["entry"],
  },
};

/**
 * Handle execution of ops note tools.
 */
async function handleOpsTool(
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    switch (name) {
      case "init_ops_notes": {
        const { initiativeId } = await resolveInitiativeContext(args);
        const result = await opsNotesService().initOpsNotes({ initiativeId });
        return result;
      }

      case "append_ops_note": {
        const { initiativeId } = await resolveInitiativeContext(args);
        const result = await opsNotesService().appendOpsNoteEntry({
          initiativeId,
          entry: args.entry as any,
        });
        return result;
      }

      default:
        throw new Error(`Unknown ops tool: ${name}`);
    }
  } catch (error) {
    throw error;
  }
}

/**
 * Register all ops note tools with the MCP server.
 */
export function registerOpsTools(server: typeof mcpServer): void {
  const tools = [initOpsNotesTool, appendOpsNoteTool];

  for (const tool of tools) {
    server.registerTool(tool, (args) => handleOpsTool(tool.name, args));
  }
}
