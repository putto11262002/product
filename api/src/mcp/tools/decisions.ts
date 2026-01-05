import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { decisionService } from "../../lib/services.js";
import {
  resolveProductId,
  buildToolResult,
  formatMcpError,
} from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * MCP tools for Decision/ADR management.
 *
 * Implements a simplified ADR workflow:
 * - request_adr: Create or update an ADR request (question + context)
 * - append_resolution: Add a proposed resolution to an ADR
 * - approve_adr: Accept one resolution as the decision
 * - set_adr_refs: Link ADR to relevant artifacts
 */

const REQUEST_ADR_TOOL: Tool = {
  name: "request_adr",
  description:
    "Create or update an Architecture Decision Record (ADR). Use this when you encounter a decision point that needs to be documented - a question requiring team input, a technical choice with tradeoffs, or a design decision. ADRs have a key (D-*), title, question, and optional context. The key must be unique within the product. If the ADR already exists (matching productId + key), it will be updated with the new values.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description: "Product UUID (provide either productId or productSlug)",
      },
      productSlug: {
        type: "string",
        description: "Product slug (provide either productId or productSlug)",
      },
      key: {
        type: "string",
        description:
          "Unique ADR key within the product (e.g., 'D-1', 'D-auth-approach'). Max 200 chars.",
      },
      title: {
        type: "string",
        description: "Brief title of the decision. Max 500 chars.",
      },
      question: {
        type: "string",
        description:
          "The question or decision to be made. Max 20,000 chars.",
      },
      contextMarkdown: {
        type: "string",
        description:
          "Optional context, background, or constraints in markdown. Max 50,000 chars.",
      },
      status: {
        type: "string",
        enum: ["draft", "pending", "accepted", "rejected", "deprecated"],
        description: "Status of the ADR. Defaults to 'draft'.",
      },
      initiativeId: {
        type: "string",
        description:
          "Optional initiative UUID this ADR is scoped to (coarse hint).",
      },
      sliceId: {
        type: "string",
        description:
          "Optional slice UUID this ADR is scoped to (coarse hint).",
      },
      tags: {
        type: "array",
        items: { type: "string" },
        description: "Optional tags for categorization.",
      },
    },
    required: ["key", "title", "question"],
  },
};

const APPEND_RESOLUTION_TOOL: Tool = {
  name: "append_resolution",
  description:
    "Add a proposed resolution option to an ADR. Each ADR can have multiple resolution options with pros, cons, and risks. Mark one as recommended if there's a clear preference. Can be called multiple times to add more options. Each resolution has a unique key within the ADR.",
  inputSchema: {
    type: "object",
    properties: {
      decisionId: {
        type: "string",
        description: "UUID of the ADR to add the resolution to.",
      },
      key: {
        type: "string",
        description:
          "Unique resolution key within the ADR (e.g., 'option-a', '1', 'postgres'). Max 200 chars.",
      },
      title: {
        type: "string",
        description: "Brief title of this resolution option. Max 500 chars.",
      },
      proposalMarkdown: {
        type: "string",
        description:
          "Detailed proposal in markdown. Max 100,000 chars. Defaults to empty string.",
      },
      pros: {
        type: "array",
        description:
          "List of pros/advantages. Each can be a string or object with {text, severity?, kind?}.",
        items: {
          oneOf: [
            { type: "string" },
            {
              type: "object",
              properties: {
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
      cons: {
        type: "array",
        description:
          "List of cons/disadvantages. Each can be a string or object with {text, severity?, kind?}.",
        items: {
          oneOf: [
            { type: "string" },
            {
              type: "object",
              properties: {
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
          "List of risks. Each can be a string or object with {text, severity?, kind?}.",
        items: {
          oneOf: [
            { type: "string" },
            {
              type: "object",
              properties: {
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
      recommended: {
        type: "boolean",
        description:
          "Whether this is the recommended resolution. Defaults to false.",
      },
      sortOrder: {
        type: "number",
        description:
          "Optional sort order for display. If not provided, auto-increments from existing resolutions.",
      },
    },
    required: ["decisionId", "key", "title"],
  },
};

const APPROVE_ADR_TOOL: Tool = {
  name: "approve_adr",
  description:
    "Approve an ADR by selecting one of its resolutions. This marks the ADR as 'accepted' and records who approved it and when. Only one resolution can be approved. The resolution must belong to the specified ADR.",
  inputSchema: {
    type: "object",
    properties: {
      decisionId: {
        type: "string",
        description: "UUID of the ADR to approve.",
      },
      approvedResolutionId: {
        type: "string",
        description:
          "UUID of the resolution to approve (must belong to this ADR).",
      },
      approvedBy: {
        type: "string",
        description:
          "Optional name/identifier of who approved this. Max 200 chars.",
      },
    },
    required: ["decisionId", "approvedResolutionId"],
  },
};

const SET_ADR_REFS_TOOL: Tool = {
  name: "set_adr_refs",
  description:
    "Link an ADR to the artifacts it affects. An ADR can reference: product briefs, requirements (FR/NFR), workflows (W-*), slices (S-*), or build sheets. This creates traceability from decisions to implementation. Each reference must specify exactly one target type (cannot mix types in a single ref). All referenced artifacts must belong to the same product as the ADR. This operation replaces all existing refs.",
  inputSchema: {
    type: "object",
    properties: {
      decisionId: {
        type: "string",
        description: "UUID of the ADR to link.",
      },
      refs: {
        type: "array",
        description:
          "Array of references. Each ref must have exactly one target ID set.",
        items: {
          type: "object",
          properties: {
            productBriefId: {
              type: "string",
              description:
                "UUID of a product brief (provide exactly one target per ref).",
            },
            requirementId: {
              type: "string",
              description:
                "UUID of a requirement (provide exactly one target per ref).",
            },
            workflowId: {
              type: "string",
              description:
                "UUID of a workflow (provide exactly one target per ref).",
            },
            sliceId: {
              type: "string",
              description:
                "UUID of a slice (provide exactly one target per ref).",
            },
            buildSheetId: {
              type: "string",
              description:
                "UUID of a build sheet (provide exactly one target per ref).",
            },
          },
        },
      },
    },
    required: ["decisionId", "refs"],
  },
};

/**
 * Register all decision tools with the MCP server.
 */
export function registerDecisionTools(server: typeof mcpServer): void {
  // request_adr
  server.registerTool(REQUEST_ADR_TOOL, async (args) => {
    try {
      const { productId } = await resolveProductId(args);
      const result = await decisionService().requestAdr({
        productId,
        key: args.key as string,
        title: args.title as string,
        question: args.question as string,
        contextMarkdown: args.contextMarkdown as string | undefined,
        status: args.status as any,
        initiativeId: args.initiativeId as string | undefined,
        sliceId: args.sliceId as string | undefined,
        tags: (args.tags as string[]) ?? [],
      });
      return buildToolResult(result);
    } catch (error) {
      return formatMcpError(error);
    }
  });

  // append_resolution
  server.registerTool(APPEND_RESOLUTION_TOOL, async (args) => {
    try {
      const result = await decisionService().appendResolution({
        decisionId: args.decisionId as string,
        resolution: {
          key: args.key as string,
          title: args.title as string,
          proposalMarkdown: (args.proposalMarkdown as string) ?? "",
          pros: (args.pros as any[]) ?? [],
          cons: (args.cons as any[]) ?? [],
          risks: (args.risks as any[]) ?? [],
          recommended: (args.recommended as boolean) ?? false,
          sortOrder: args.sortOrder as number | undefined,
        },
      });
      return buildToolResult(result);
    } catch (error) {
      return formatMcpError(error);
    }
  });

  // approve_adr
  server.registerTool(APPROVE_ADR_TOOL, async (args) => {
    try {
      await decisionService().approveAdr({
        decisionId: args.decisionId as string,
        approvedResolutionId: args.approvedResolutionId as string,
        approvedBy: args.approvedBy as string | undefined,
      });
      return buildToolResult({
        success: true,
        message: "ADR approved successfully",
      });
    } catch (error) {
      return formatMcpError(error);
    }
  });

  // set_adr_refs
  server.registerTool(SET_ADR_REFS_TOOL, async (args) => {
    try {
      const result = await decisionService().setAdrRefs({
        decisionId: args.decisionId as string,
        refs: (args.refs as any[]) ?? [],
      });
      return buildToolResult(result);
    } catch (error) {
      return formatMcpError(error);
    }
  });
}
