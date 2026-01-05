import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { readService } from "../../lib/services.js";
import { resolveProductId, resolveInitiativeContext, buildToolResult, formatMcpError } from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * MCP Read Tools for product-docs.
 *
 * These tools provide read-only access to all layers of the product docs system:
 * - Products and Initiatives
 * - Layer 1: Briefs, Outcomes, Requirements, Targeting
 * - Layer 2: Workflows (W-*) and Slices (S-*)
 * - Layer 3: Build Sheets (stories + tasks)
 * - Layer 4: Execution Plans, Execution ADRs, Execution Runs
 * - ADRs (Architecture Decision Records)
 */

// ============================================================================
// Tool Definitions
// ============================================================================

const LIST_PRODUCTS_TOOL: Tool = {
  name: "list_products",
  description:
    "List all products in the system. Use this to discover available products or find a product by slug before working with initiatives. " +
    "Returns id, slug, and name for each product.",
  inputSchema: {
    type: "object",
    properties: {
      limit: {
        type: "number",
        description: "Maximum number of results to return (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const LIST_INITIATIVES_TOOL: Tool = {
  name: "list_initiatives",
  description:
    "List initiatives for a product. Use this to find an initiative by key or discover all initiatives in a product. " +
    "Returns id, key, name, and status for each initiative. " +
    "You can provide either productId (UUID) or productSlug.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description: "Product UUID. Alternative: use productSlug instead.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (e.g., 'myapp'). Will be resolved to productId.",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_INITIATIVE_TOOL: Tool = {
  name: "show_initiative",
  description:
    "Get complete Layer 1 details for an initiative: brief, outcomes, requirements, and targeting. " +
    "This is the primary source of truth for initiative scope. Use this before working with workflows or slices. " +
    "You can provide either initiativeId (UUID) or (productSlug/productId + initiativeKey).",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID. Alternative: use productId/productSlug + initiativeKey instead.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using initiativeKey). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using initiativeKey). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (e.g., 'v0', 'v1'). Requires productId or productSlug.",
      },
    },
  },
};

const LIST_REQUIREMENTS_TOOL: Tool = {
  name: "list_requirements",
  description:
    "List requirements for a product. Requirements are the stable building blocks (FR-*, NFR-*) that define product capabilities. " +
    "Use this to browse available requirements before mapping them to initiatives, workflows, or slices. " +
    "You can filter by kind (functional/non_functional) and optionally exclude deprecated requirements.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description: "Product UUID. Alternative: use productSlug instead.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (e.g., 'myapp'). Will be resolved to productId.",
      },
      kind: {
        type: "string",
        enum: ["FR", "NFR"],
        description: "Filter by requirement kind: FR (functional) or NFR (non-functional) (optional)",
      },
      includeDeprecated: {
        type: "boolean",
        description: "Include deprecated requirements (default: true)",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_REQUIREMENT_TOOL: Tool = {
  name: "show_requirement",
  description:
    "Get detailed information about a single requirement. " +
    "You can look up by requirementId (UUID) or by (productId/productSlug + key).",
  inputSchema: {
    type: "object",
    properties: {
      requirementId: {
        type: "string",
        description: "Requirement UUID. Alternative: use productId/productSlug + key instead.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using key). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using key). Alternative: use productId.",
      },
      key: {
        type: "string",
        description: "Requirement key (e.g., 'FR-1', 'NFR-3'). Requires productId or productSlug.",
      },
    },
  },
};

const LIST_WORKFLOWS_TOOL: Tool = {
  name: "list_workflows",
  description:
    "List workflows (W-*) for an initiative. Workflows define the user journeys and operational processes. " +
    "Use this to discover available workflows before viewing workflow cards. " +
    "You can provide either initiativeId or (productSlug/productId + initiativeKey).",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID. Alternative: use productId/productSlug + initiativeKey instead.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using initiativeKey). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using initiativeKey). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (e.g., 'v0'). Requires productId or productSlug.",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_WORKFLOW_TOOL: Tool = {
  name: "show_workflow",
  description:
    "Get a workflow with its active card, steps, failures, and requirement mappings. " +
    "The active card (W* with highest version) contains the detailed workflow definition. " +
    "You can provide workflowId (UUID) or (productSlug/productId + initiativeKey + workflowKey).",
  inputSchema: {
    type: "object",
    properties: {
      workflowId: {
        type: "string",
        description: "Workflow UUID. Alternative: use productId/productSlug + initiativeKey + workflowKey.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using keys). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using keys). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (required if using workflowKey). Requires productId or productSlug.",
      },
      workflowKey: {
        type: "string",
        description: "Workflow key (e.g., 'W-1'). Requires productId/productSlug + initiativeKey.",
      },
    },
  },
};

const LIST_SLICES_TOOL: Tool = {
  name: "list_slices",
  description:
    "List slices (S-*) for an initiative. Slices are vertical shipping contracts that combine requirements and workflow steps. " +
    "Use this to discover available slices before viewing slice details or build sheets. " +
    "You can provide either initiativeId or (productSlug/productId + initiativeKey).",
  inputSchema: {
    type: "object",
    properties: {
      initiativeId: {
        type: "string",
        description: "Initiative UUID. Alternative: use productId/productSlug + initiativeKey instead.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using initiativeKey). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using initiativeKey). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (e.g., 'v0'). Requires productId or productSlug.",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_SLICE_TOOL: Tool = {
  name: "show_slice",
  description:
    "Get a slice with its inclusions (requirement keys + workflow step IDs). " +
    "Inclusions define the atomic shipping contract for this slice. " +
    "You can provide sliceId (UUID) or (productSlug/productId + initiativeKey + sliceKey).",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "Slice UUID. Alternative: use productId/productSlug + initiativeKey + sliceKey.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using keys). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using keys). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (required if using sliceKey). Requires productId or productSlug.",
      },
      sliceKey: {
        type: "string",
        description: "Slice key (e.g., 'S-1'). Requires productId/productSlug + initiativeKey.",
      },
    },
  },
};

const SHOW_BUILD_SHEET_TOOL: Tool = {
  name: "show_build_sheet",
  description:
    "Get the build sheet for a slice. Build sheets contain stories (user-facing features) and tasks (categorized implementation steps). " +
    "This is the Layer 3 work breakdown that bridges product design and implementation. " +
    "You can provide sliceId (UUID) or (productSlug/productId + initiativeKey + sliceKey).",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "Slice UUID. Alternative: use productId/productSlug + initiativeKey + sliceKey.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using keys). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using keys). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (required if using sliceKey). Requires productId or productSlug.",
      },
      sliceKey: {
        type: "string",
        description: "Slice key (e.g., 'S-1'). Requires productId/productSlug + initiativeKey.",
      },
    },
  },
};

const LIST_ADRS_TOOL: Tool = {
  name: "list_adrs",
  description:
    "List Architecture Decision Records (ADRs) for a product. ADRs capture important product and technical decisions. " +
    "Use this to discover existing decisions before creating new ones or referencing decisions in workflows/slices. " +
    "You can provide either productId (UUID) or productSlug.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description: "Product UUID. Alternative: use productSlug instead.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (e.g., 'myapp'). Will be resolved to productId.",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_ADR_TOOL: Tool = {
  name: "show_adr",
  description:
    "Get an ADR with its resolutions and references. " +
    "Resolutions track the decision-making process. References link the ADR to related product docs (briefs, requirements, workflows, slices). " +
    "You can provide decisionId (UUID) or (productSlug/productId + adrKey).",
  inputSchema: {
    type: "object",
    properties: {
      decisionId: {
        type: "string",
        description: "Decision UUID. Alternative: use productId/productSlug + adrKey.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using adrKey). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using adrKey). Alternative: use productId.",
      },
      adrKey: {
        type: "string",
        description: "ADR key (e.g., 'ADR-1'). Requires productId or productSlug.",
      },
    },
  },
};

const LIST_EXECUTION_PLANS_TOOL: Tool = {
  name: "list_execution_plans",
  description:
    "List execution plans for a slice or build sheet. Execution plans are generated implementation roadmaps with gating (GREEN/YELLOW/RED). " +
    "Use this to find existing execution plans before creating runs. " +
    "Provide either sliceId/sliceKey or buildSheetId (exactly one).",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "Slice UUID. Mutually exclusive with buildSheetId.",
      },
      sliceKey: {
        type: "string",
        description: "Slice key (e.g., 'S-1'). Requires productId/productSlug + initiativeKey. Mutually exclusive with buildSheetId.",
      },
      buildSheetId: {
        type: "string",
        description: "Build sheet UUID. Mutually exclusive with sliceId/sliceKey.",
      },
      productId: {
        type: "string",
        description: "Product UUID (required if using sliceKey). Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug (required if using sliceKey). Alternative: use productId.",
      },
      initiativeKey: {
        type: "string",
        description: "Initiative key (required if using sliceKey). Requires productId or productSlug.",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_EXECUTION_PLAN_TOOL: Tool = {
  name: "show_execution_plan",
  description:
    "Get detailed execution plan including gating status, milestones, and implementation strategy. " +
    "Use this to understand the approved implementation approach before creating execution runs.",
  inputSchema: {
    type: "object",
    properties: {
      executionPlanId: {
        type: "string",
        description: "Execution plan UUID",
      },
    },
    required: ["executionPlanId"],
  },
};

const LIST_EXECUTION_ADRS_TOOL: Tool = {
  name: "list_execution_adrs",
  description:
    "List execution ADRs (implementation decisions during execution). " +
    "These are tactical decisions made while implementing a build sheet. " +
    "Filter by product, build sheet, or approval status. Must provide at least productId/productSlug or buildSheetId.",
  inputSchema: {
    type: "object",
    properties: {
      productId: {
        type: "string",
        description: "Product UUID. Alternative: use productSlug.",
      },
      productSlug: {
        type: "string",
        description: "Product slug. Alternative: use productId.",
      },
      buildSheetId: {
        type: "string",
        description: "Build sheet UUID to filter by.",
      },
      status: {
        type: "string",
        enum: ["pending", "approved", "archived"],
        description: "Filter by approval status (optional)",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_EXECUTION_ADR_TOOL: Tool = {
  name: "show_execution_adr",
  description:
    "Get an execution ADR with its options. " +
    "Options represent different implementation approaches considered during execution.",
  inputSchema: {
    type: "object",
    properties: {
      executionAdrId: {
        type: "string",
        description: "Execution ADR UUID",
      },
    },
    required: ["executionAdrId"],
  },
};

const LIST_EXECUTION_RUNS_TOOL: Tool = {
  name: "list_execution_runs",
  description:
    "List execution runs. Each run represents an attempt to implement an execution plan (linked to PRs, branches). " +
    "Filter by execution plan or run status. Use this to monitor implementation progress.",
  inputSchema: {
    type: "object",
    properties: {
      executionPlanId: {
        type: "string",
        description: "Filter by execution plan UUID (optional)",
      },
      status: {
        type: "string",
        enum: ["active", "merged", "closed", "canceled"],
        description: "Filter by run status (optional)",
      },
      limit: {
        type: "number",
        description: "Maximum number of results (1-1000, default 100)",
        minimum: 1,
        maximum: 1000,
      },
    },
  },
};

const SHOW_EXECUTION_RUN_TOOL: Tool = {
  name: "show_execution_run",
  description:
    "Get an execution run with its event stream. " +
    "Events track the step-by-step progress, decisions, and outcomes during implementation.",
  inputSchema: {
    type: "object",
    properties: {
      executionRunId: {
        type: "string",
        description: "Execution run UUID",
      },
    },
    required: ["executionRunId"],
  },
};

// ============================================================================
// Tool Handlers
// ============================================================================

async function handleListProducts(args: Record<string, unknown>) {
  try {
    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listProducts({ limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Check that the database is accessible and contains products.",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListInitiatives(args: Record<string, unknown>) {
  try {
    let productId: string;

    if (args.productSlug) {
      const resolved = await resolveProductId(args.productSlug as string);
      productId = resolved.productId;
    } else if (args.productId) {
      productId = args.productId as string;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide either productId or productSlug",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listInitiatives({ productId, limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_products to find valid product identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowInitiative(args: Record<string, unknown>) {
  try {
    let initiativeId: string;

    if (args.initiativeId) {
      initiativeId = args.initiativeId as string;
    } else if (args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);
      initiativeId = context.initiativeId;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either initiativeId OR (productId/productSlug + initiativeKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getInitiativeLayer1({ initiativeId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Initiative not found",
            code: "NOT_FOUND",
            suggestion: "Use list_initiatives to find valid initiative identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_initiatives to find valid initiative identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListRequirements(args: Record<string, unknown>) {
  try {
    let productId: string;

    if (args.productSlug) {
      const resolved = await resolveProductId(args.productSlug as string);
      productId = resolved.productId;
    } else if (args.productId) {
      productId = args.productId as string;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide either productId or productSlug",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const kind = args.kind as "FR" | "NFR" | undefined;
    const includeDeprecated = typeof args.includeDeprecated === "boolean" ? args.includeDeprecated : true;
    const limit = typeof args.limit === "number" ? args.limit : undefined;

    const result = await readService().listRequirements({
      productId,
      kind,
      includeDeprecated,
      limit,
    });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_products to find valid product identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowRequirement(args: Record<string, unknown>) {
  try {
    let requirementId: string | undefined;
    let productId: string | undefined;
    let key: string | undefined;

    if (args.requirementId) {
      requirementId = args.requirementId as string;
    } else if (args.key && (args.productId || args.productSlug)) {
      if (args.productSlug) {
        const resolved = await resolveProductId(args.productSlug as string);
        productId = resolved.productId;
      } else {
        productId = args.productId as string;
      }
      key = args.key as string;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either requirementId OR (productId/productSlug + key)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getRequirement({ requirementId, productId, key });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Requirement not found",
            code: "NOT_FOUND",
            suggestion: "Use list_requirements to find valid requirement identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_requirements to find valid requirement identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListWorkflows(args: Record<string, unknown>) {
  try {
    let initiativeId: string;

    if (args.initiativeId) {
      initiativeId = args.initiativeId as string;
    } else if (args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);
      initiativeId = context.initiativeId;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either initiativeId OR (productId/productSlug + initiativeKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listWorkflows({ initiativeId, limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use show_initiative or list_initiatives to find valid initiative identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowWorkflow(args: Record<string, unknown>) {
  try {
    let workflowId: string;

    if (args.workflowId) {
      workflowId = args.workflowId as string;
    } else if (args.workflowKey && args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);

      // List workflows to find the one with matching key
      const workflows = await readService().listWorkflows({ initiativeId: context.initiativeId, limit: 1000 });
      const workflow = workflows.find(w => w.key === args.workflowKey);

      if (!workflow) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: "Workflow not found",
              code: "NOT_FOUND",
              suggestion: `Workflow with key '${args.workflowKey}' not found in initiative '${initiativeKey}'. Use list_workflows to find valid workflow keys.`,
            }, null, 2),
          }],
          isError: true,
        };
      }

      workflowId = workflow.id;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either workflowId OR (productId/productSlug + initiativeKey + workflowKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getWorkflow({ workflowId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Workflow not found",
            code: "NOT_FOUND",
            suggestion: "Use list_workflows to find valid workflow identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_workflows to find valid workflow identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListSlices(args: Record<string, unknown>) {
  try {
    let initiativeId: string;

    if (args.initiativeId) {
      initiativeId = args.initiativeId as string;
    } else if (args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);
      initiativeId = context.initiativeId;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either initiativeId OR (productId/productSlug + initiativeKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listSlices({ initiativeId, limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use show_initiative or list_initiatives to find valid initiative identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowSlice(args: Record<string, unknown>) {
  try {
    let sliceId: string;

    if (args.sliceId) {
      sliceId = args.sliceId as string;
    } else if (args.sliceKey && args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);

      // List slices to find the one with matching key
      const slices = await readService().listSlices({ initiativeId: context.initiativeId, limit: 1000 });
      const slice = slices.find(s => s.key === args.sliceKey);

      if (!slice) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: "Slice not found",
              code: "NOT_FOUND",
              suggestion: `Slice with key '${args.sliceKey}' not found in initiative '${initiativeKey}'. Use list_slices to find valid slice keys.`,
            }, null, 2),
          }],
          isError: true,
        };
      }

      sliceId = slice.id;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either sliceId OR (productId/productSlug + initiativeKey + sliceKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getSlice({ sliceId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Slice not found",
            code: "NOT_FOUND",
            suggestion: "Use list_slices to find valid slice identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_slices to find valid slice identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowBuildSheet(args: Record<string, unknown>) {
  try {
    let sliceId: string;

    if (args.sliceId) {
      sliceId = args.sliceId as string;
    } else if (args.sliceKey && args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);

      // List slices to find the one with matching key
      const slices = await readService().listSlices({ initiativeId: context.initiativeId, limit: 1000 });
      const slice = slices.find(s => s.key === args.sliceKey);

      if (!slice) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: "Slice not found",
              code: "NOT_FOUND",
              suggestion: `Slice with key '${args.sliceKey}' not found in initiative '${initiativeKey}'. Use list_slices to find valid slice keys.`,
            }, null, 2),
          }],
          isError: true,
        };
      }

      sliceId = slice.id;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either sliceId OR (productId/productSlug + initiativeKey + sliceKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getBuildSheet({ sliceId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Build sheet not found",
            code: "NOT_FOUND",
            suggestion: "This slice may not have a build sheet yet. Use show_slice to verify the slice exists.",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_slices to find valid slice identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListAdrs(args: Record<string, unknown>) {
  try {
    let productId: string;

    if (args.productSlug) {
      const resolved = await resolveProductId(args.productSlug as string);
      productId = resolved.productId;
    } else if (args.productId) {
      productId = args.productId as string;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide either productId or productSlug",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listAdrs({ productId, limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_products to find valid product identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowAdr(args: Record<string, unknown>) {
  try {
    let decisionId: string;

    if (args.decisionId) {
      decisionId = args.decisionId as string;
    } else if (args.adrKey && (args.productId || args.productSlug)) {
      let productId: string;
      if (args.productSlug) {
        const resolved = await resolveProductId(args.productSlug as string);
        productId = resolved.productId;
      } else {
        productId = args.productId as string;
      }

      // List ADRs to find the one with matching key
      const adrs = await readService().listAdrs({ productId, limit: 1000 });
      const adr = adrs.find(a => a.key === args.adrKey);

      if (!adr) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: "ADR not found",
              code: "NOT_FOUND",
              suggestion: `ADR with key '${args.adrKey}' not found. Use list_adrs to find valid ADR keys.`,
            }, null, 2),
          }],
          isError: true,
        };
      }

      decisionId = adr.id;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either decisionId OR (productId/productSlug + adrKey)",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getAdr({ decisionId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "ADR not found",
            code: "NOT_FOUND",
            suggestion: "Use list_adrs to find valid ADR identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_adrs to find valid ADR identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListExecutionPlans(args: Record<string, unknown>) {
  try {
    let sliceId: string | undefined;
    let buildSheetId: string | undefined;

    if (args.sliceId) {
      sliceId = args.sliceId as string;
    } else if (args.sliceKey && args.initiativeKey && (args.productId || args.productSlug)) {
      const productIdentifier = (args.productId || args.productSlug) as string;
      const initiativeKey = args.initiativeKey as string;
      const context = await resolveInitiativeContext(productIdentifier, initiativeKey);

      // List slices to find the one with matching key
      const slices = await readService().listSlices({ initiativeId: context.initiativeId, limit: 1000 });
      const slice = slices.find(s => s.key === args.sliceKey);

      if (!slice) {
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              error: "Slice not found",
              code: "NOT_FOUND",
              suggestion: `Slice with key '${args.sliceKey}' not found. Use list_slices to find valid slice keys.`,
            }, null, 2),
          }],
          isError: true,
        };
      }

      sliceId = slice.id;
    } else if (args.buildSheetId) {
      buildSheetId = args.buildSheetId as string;
    } else {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Invalid parameters",
            code: "VALIDATION",
            suggestion: "Provide either sliceId, (productId/productSlug + initiativeKey + sliceKey), OR buildSheetId",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const limit = typeof args.limit === "number" ? args.limit : undefined;
    const result = await readService().listExecutionPlans({ sliceId, buildSheetId, limit });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_slices or show_build_sheet to find valid identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowExecutionPlan(args: Record<string, unknown>) {
  try {
    const executionPlanId = args.executionPlanId as string;

    if (!executionPlanId) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide executionPlanId",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getExecutionPlan({ executionPlanId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Execution plan not found",
            code: "NOT_FOUND",
            suggestion: "Use list_execution_plans to find valid execution plan identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_execution_plans to find valid execution plan identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListExecutionAdrs(args: Record<string, unknown>) {
  try {
    let productId: string | undefined;
    const buildSheetId = args.buildSheetId as string | undefined;

    if (args.productSlug) {
      const resolved = await resolveProductId(args.productSlug as string);
      productId = resolved.productId;
    } else if (args.productId) {
      productId = args.productId as string;
    }

    if (!productId && !buildSheetId) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide either productId/productSlug OR buildSheetId",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const status = args.status as "pending" | "approved" | "archived" | undefined;
    const limit = typeof args.limit === "number" ? args.limit : undefined;

    const result = await readService().listExecutionAdrs({
      productId,
      buildSheetId,
      status,
      limit,
    });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_products or show_build_sheet to find valid identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowExecutionAdr(args: Record<string, unknown>) {
  try {
    const executionAdrId = args.executionAdrId as string;

    if (!executionAdrId) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide executionAdrId",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getExecutionAdr({ executionAdrId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Execution ADR not found",
            code: "NOT_FOUND",
            suggestion: "Use list_execution_adrs to find valid execution ADR identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_execution_adrs to find valid execution ADR identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleListExecutionRuns(args: Record<string, unknown>) {
  try {
    const executionPlanId = args.executionPlanId as string | undefined;
    const status = args.status as "active" | "merged" | "closed" | "canceled" | undefined;
    const limit = typeof args.limit === "number" ? args.limit : undefined;

    const result = await readService().listExecutionRuns({
      executionPlanId,
      status,
      limit,
    });
    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_execution_plans to find valid execution plan identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

async function handleShowExecutionRun(args: Record<string, unknown>) {
  try {
    const executionRunId = args.executionRunId as string;

    if (!executionRunId) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Missing required parameter",
            code: "VALIDATION",
            suggestion: "Provide executionRunId",
          }, null, 2),
        }],
        isError: true,
      };
    }

    const result = await readService().getExecutionRun({ executionRunId });

    if (!result) {
      return {
        content: [{
          type: "text" as const,
          text: JSON.stringify({
            error: "Execution run not found",
            code: "NOT_FOUND",
            suggestion: "Use list_execution_runs to find valid execution run identifiers",
          }, null, 2),
        }],
        isError: true,
      };
    }

    return buildToolResult(result);
  } catch (error) {
    const mcpError = formatMcpError(error);
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({
          error: mcpError.message,
          code: mcpError.code,
          suggestion: "Use list_execution_runs to find valid execution run identifiers",
        }, null, 2),
      }],
      isError: true,
    };
  }
}

// ============================================================================
// Registration
// ============================================================================

/**
 * Register all read tools with the MCP server.
 */
export function registerReadTools(server: typeof mcpServer): void {
  server.registerTool(LIST_PRODUCTS_TOOL, handleListProducts);
  server.registerTool(LIST_INITIATIVES_TOOL, handleListInitiatives);
  server.registerTool(SHOW_INITIATIVE_TOOL, handleShowInitiative);
  server.registerTool(LIST_REQUIREMENTS_TOOL, handleListRequirements);
  server.registerTool(SHOW_REQUIREMENT_TOOL, handleShowRequirement);
  server.registerTool(LIST_WORKFLOWS_TOOL, handleListWorkflows);
  server.registerTool(SHOW_WORKFLOW_TOOL, handleShowWorkflow);
  server.registerTool(LIST_SLICES_TOOL, handleListSlices);
  server.registerTool(SHOW_SLICE_TOOL, handleShowSlice);
  server.registerTool(SHOW_BUILD_SHEET_TOOL, handleShowBuildSheet);
  server.registerTool(LIST_ADRS_TOOL, handleListAdrs);
  server.registerTool(SHOW_ADR_TOOL, handleShowAdr);
  server.registerTool(LIST_EXECUTION_PLANS_TOOL, handleListExecutionPlans);
  server.registerTool(SHOW_EXECUTION_PLAN_TOOL, handleShowExecutionPlan);
  server.registerTool(LIST_EXECUTION_ADRS_TOOL, handleListExecutionAdrs);
  server.registerTool(SHOW_EXECUTION_ADR_TOOL, handleShowExecutionAdr);
  server.registerTool(LIST_EXECUTION_RUNS_TOOL, handleListExecutionRuns);
  server.registerTool(SHOW_EXECUTION_RUN_TOOL, handleShowExecutionRun);
}
