import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import {
  executionPlanService,
  executionAdrService,
  executionRunService,
} from "../../lib/services.js";
import { buildToolResult, formatMcpError } from "../utils.js";
import type { mcpServer } from "../server.js";

/**
 * ExecutionPlan Tools
 */
const draftExecutionPlanTool: Tool = {
  name: "draft_execution_plan",
  description:
    "Create a draft execution plan for a slice. The plan contains implementation details in Markdown. Can reference a previous plan via supersedesExecutionPlanId. Plans start as 'draft' and must be approved to be executable.",
  inputSchema: {
    type: "object",
    properties: {
      sliceId: {
        type: "string",
        description: "UUID of the slice to create an execution plan for",
      },
      title: {
        type: "string",
        description: "Title of the execution plan (1-500 chars)",
      },
      planMarkdown: {
        type: "string",
        description:
          "Implementation plan in Markdown format (1-200,000 chars)",
      },
      supersedesExecutionPlanId: {
        type: "string",
        description:
          "Optional: UUID of a previous execution plan that this plan supersedes",
      },
      createdBy: {
        type: "string",
        description: "Optional: identifier of the creator (1-200 chars)",
      },
    },
    required: ["sliceId", "title", "planMarkdown"],
  },
};

const approveExecutionPlanTool: Tool = {
  name: "approve_execution_plan",
  description:
    "Approve an execution plan, making it executable. Automatically supersedes any previously approved plan for the same build sheet. Blocked if there are unresolved execution ADRs (status != 'approved' or reconciledAt is null).",
  inputSchema: {
    type: "object",
    properties: {
      executionPlanId: {
        type: "string",
        description: "UUID of the execution plan to approve",
      },
      approvedBy: {
        type: "string",
        description: "Optional: identifier of the approver (1-200 chars)",
      },
    },
    required: ["executionPlanId"],
  },
};

const cancelExecutionPlanTool: Tool = {
  name: "cancel_execution_plan",
  description:
    "Cancel an execution plan. Canceled plans cannot be approved or executed.",
  inputSchema: {
    type: "object",
    properties: {
      executionPlanId: {
        type: "string",
        description: "UUID of the execution plan to cancel",
      },
    },
    required: ["executionPlanId"],
  },
};

/**
 * ExecutionAdr Tools
 */
const requestExecutionAdrTool: Tool = {
  name: "request_execution_adr",
  description:
    "Create an execution-time ADR - a blocking decision that must be resolved before the execution plan can be approved. Use when implementation reveals a decision point not covered by product ADRs. ADR keys are unique per product and cannot be reused across build sheets.",
  inputSchema: {
    type: "object",
    properties: {
      buildSheetId: {
        type: "string",
        description: "UUID of the build sheet this ADR is for",
      },
      key: {
        type: "string",
        description:
          "Unique key for this ADR within the product (e.g., 'auth-library-choice'), 1-200 chars",
      },
      title: {
        type: "string",
        description: "Title of the decision to be made (1-500 chars)",
      },
      question: {
        type: "string",
        description:
          "The question that needs to be answered (1-20,000 chars)",
      },
      contextMarkdown: {
        type: "string",
        description:
          "Optional: additional context in Markdown (1-50,000 chars)",
      },
      tags: {
        type: "array",
        items: { type: "string" },
        description: "Optional: tags for categorization",
      },
      createdBy: {
        type: "string",
        description: "Optional: identifier of the creator (1-200 chars)",
      },
    },
    required: ["buildSheetId", "key", "title", "question"],
  },
};

const addExecutionAdrOptionTool: Tool = {
  name: "add_execution_adr_option",
  description:
    "Add an option to an execution ADR. Options are append-only. Each option presents a possible resolution with pros, cons, and risks. Exactly one option can be approved.",
  inputSchema: {
    type: "object",
    properties: {
      executionAdrId: {
        type: "string",
        description: "UUID of the execution ADR to add an option to",
      },
      option: {
        type: "object",
        description: "The option to add",
        properties: {
          key: {
            type: "string",
            description:
              "Unique key for this option within the ADR (e.g., 'option-a'), 1-200 chars",
          },
          title: {
            type: "string",
            description: "Title of this option (1-500 chars)",
          },
          proposalMarkdown: {
            type: "string",
            description:
              "Detailed proposal in Markdown (0-100,000 chars, defaults to empty)",
          },
          sources: {
            type: "array",
            description:
              "Optional: sources/references (URLs or objects with url/title/note/accessedAt)",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    url: { type: "string" },
                    title: { type: "string" },
                    note: { type: "string" },
                    accessedAt: { type: "string" },
                  },
                  required: ["url"],
                },
              ],
            },
          },
          pros: {
            type: "array",
            description:
              "Optional: advantages (strings or objects with text/severity/kind)",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    severity: { type: "string", enum: ["low", "medium", "high"] },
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
              "Optional: disadvantages (strings or objects with text/severity/kind)",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    severity: { type: "string", enum: ["low", "medium", "high"] },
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
              "Optional: risks (strings or objects with text/severity/kind)",
            items: {
              oneOf: [
                { type: "string" },
                {
                  type: "object",
                  properties: {
                    text: { type: "string" },
                    severity: { type: "string", enum: ["low", "medium", "high"] },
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
              "Optional: whether this option is recommended (defaults to false)",
          },
          sortOrder: {
            type: "number",
            description:
              "Optional: sort order (auto-increments if not provided)",
          },
        },
        required: ["key", "title"],
      },
    },
    required: ["executionAdrId", "option"],
  },
};

const approveExecutionAdrTool: Tool = {
  name: "approve_execution_adr",
  description:
    "Approve an execution ADR by selecting one of its options. This resolves the decision but does not unblock the execution plan until the ADR is also reconciled (applied to code/docs).",
  inputSchema: {
    type: "object",
    properties: {
      executionAdrId: {
        type: "string",
        description: "UUID of the execution ADR to approve",
      },
      approvedOptionId: {
        type: "string",
        description: "UUID of the option to approve",
      },
      approvedBy: {
        type: "string",
        description: "Optional: identifier of the approver (1-200 chars)",
      },
      decisionMarkdown: {
        type: "string",
        description:
          "Optional: additional decision rationale in Markdown (1-100,000 chars)",
      },
    },
    required: ["executionAdrId", "approvedOptionId"],
  },
};

const reconcileExecutionAdrTool: Tool = {
  name: "reconcile_execution_adr",
  description:
    "Mark an execution ADR as reconciled (applied to code). This indicates the decision has been incorporated into the repo knowledge base (Tech Image). Both approval and reconciliation are required to unblock execution plan approval.",
  inputSchema: {
    type: "object",
    properties: {
      executionAdrId: {
        type: "string",
        description: "UUID of the execution ADR to reconcile",
      },
      reconciledBy: {
        type: "string",
        description: "Optional: identifier of who reconciled (1-200 chars)",
      },
      reconciledRef: {
        type: "string",
        description:
          "Optional: reference to where this was reconciled (commit SHA, PR URL, etc., 1-2000 chars)",
      },
    },
    required: ["executionAdrId"],
  },
};

/**
 * ExecutionRun Tools
 */
const startExecutionRunTool: Tool = {
  name: "start_execution_run",
  description:
    "Start a new execution run for an approved plan. Creates a run record with attempt number. Multiple runs can exist for the same plan (retries). Only one active run is allowed per plan at a time.",
  inputSchema: {
    type: "object",
    properties: {
      executionPlanId: {
        type: "string",
        description: "UUID of the approved execution plan to run",
      },
      repoRef: {
        type: "string",
        description: "Optional: repository reference (commit SHA, 1-2000 chars)",
      },
      baseBranch: {
        type: "string",
        description: "Optional: base branch name (1-500 chars)",
      },
      branchName: {
        type: "string",
        description: "Optional: working branch name (1-500 chars)",
      },
      worktreePath: {
        type: "string",
        description: "Optional: path to git worktree (1-5000 chars)",
      },
      prUrl: {
        type: "string",
        description: "Optional: pull request URL (1-5000 chars)",
      },
      startedBy: {
        type: "string",
        description: "Optional: identifier of who started the run (1-200 chars)",
      },
    },
    required: ["executionPlanId"],
  },
};

const appendRunEventTool: Tool = {
  name: "append_run_event",
  description:
    "Append a log event to an execution run. Use to track: task progress, file changes, commits, errors, etc. Events are append-only and timestamped.",
  inputSchema: {
    type: "object",
    properties: {
      executionRunId: {
        type: "string",
        description: "UUID of the execution run to append to",
      },
      type: {
        type: "string",
        description:
          "Event type (1-200 chars, defaults to 'note'). Examples: 'task', 'commit', 'error', 'note'",
      },
      bodyMarkdown: {
        type: "string",
        description: "Event body in Markdown (1-200,000 chars)",
      },
      actor: {
        type: "string",
        description: "Optional: identifier of the actor (1-200 chars)",
      },
    },
    required: ["executionRunId", "bodyMarkdown"],
  },
};

const endExecutionRunTool: Tool = {
  name: "end_execution_run",
  description:
    "End an execution run with a final status. Statuses: 'active' (default), 'merged' (success, PR merged), 'closed' (PR closed without merge), 'canceled' (run aborted). Ending statuses (merged/closed/canceled) set endedAt timestamp.",
  inputSchema: {
    type: "object",
    properties: {
      executionRunId: {
        type: "string",
        description: "UUID of the execution run to end",
      },
      status: {
        type: "string",
        description: "Final status: 'active', 'merged', 'closed', or 'canceled'",
        enum: ["active", "merged", "closed", "canceled"],
      },
      actor: {
        type: "string",
        description: "Optional: identifier of who ended the run (1-200 chars)",
      },
    },
    required: ["executionRunId", "status"],
  },
};

/**
 * Tool handlers
 */
async function handleDraftExecutionPlan(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const result = await executionPlanService().draftExecutionPlan({
      sliceId: args.sliceId as string,
      title: args.title as string,
      planMarkdown: args.planMarkdown as string,
      supersedesExecutionPlanId: args.supersedesExecutionPlanId as
        | string
        | undefined,
      createdBy: args.createdBy as string | undefined,
    });
    return buildToolResult(result);
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleApproveExecutionPlan(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    await executionPlanService().approveExecutionPlan({
      executionPlanId: args.executionPlanId as string,
      approvedBy: args.approvedBy as string | undefined,
    });
    return buildToolResult({ success: true });
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleCancelExecutionPlan(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    await executionPlanService().cancelExecutionPlan({
      executionPlanId: args.executionPlanId as string,
    });
    return buildToolResult({ success: true });
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleRequestExecutionAdr(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const result = await executionAdrService().requestExecutionAdr({
      buildSheetId: args.buildSheetId as string,
      key: args.key as string,
      title: args.title as string,
      question: args.question as string,
      contextMarkdown: args.contextMarkdown as string | undefined,
      tags: (args.tags as string[]) || [],
      createdBy: args.createdBy as string | undefined,
    });
    return buildToolResult(result);
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleAddExecutionAdrOption(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const result = await executionAdrService().appendExecutionAdrOption({
      executionAdrId: args.executionAdrId as string,
      option: args.option as any,
    });
    return buildToolResult(result);
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleApproveExecutionAdr(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    await executionAdrService().approveExecutionAdr({
      executionAdrId: args.executionAdrId as string,
      approvedOptionId: args.approvedOptionId as string,
      approvedBy: args.approvedBy as string | undefined,
      decisionMarkdown: args.decisionMarkdown as string | undefined,
    });
    return buildToolResult({ success: true });
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleReconcileExecutionAdr(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    await executionAdrService().reconcileExecutionAdr({
      executionAdrId: args.executionAdrId as string,
      reconciledBy: args.reconciledBy as string | undefined,
      reconciledRef: args.reconciledRef as string | undefined,
    });
    return buildToolResult({ success: true });
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleStartExecutionRun(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const result = await executionRunService().startExecutionRun({
      executionPlanId: args.executionPlanId as string,
      repoRef: args.repoRef as string | undefined,
      baseBranch: args.baseBranch as string | undefined,
      branchName: args.branchName as string | undefined,
      worktreePath: args.worktreePath as string | undefined,
      prUrl: args.prUrl as string | undefined,
      startedBy: args.startedBy as string | undefined,
    });
    return buildToolResult(result);
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleAppendRunEvent(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    const result = await executionRunService().appendExecutionRunNote({
      executionRunId: args.executionRunId as string,
      type: (args.type as string) || "note",
      bodyMarkdown: args.bodyMarkdown as string,
      actor: args.actor as string | undefined,
    });
    return buildToolResult(result);
  } catch (error) {
    return formatMcpError(error);
  }
}

async function handleEndExecutionRun(
  args: Record<string, unknown>
): Promise<unknown> {
  try {
    await executionRunService().setExecutionRunStatus({
      executionRunId: args.executionRunId as string,
      status: args.status as any,
      actor: args.actor as string | undefined,
    });
    return buildToolResult({ success: true });
  } catch (error) {
    return formatMcpError(error);
  }
}

/**
 * Register all execution tools with the MCP server.
 */
export function registerExecutionTools(server: typeof mcpServer): void {
  // ExecutionPlan tools
  server.registerTool(draftExecutionPlanTool, handleDraftExecutionPlan);
  server.registerTool(approveExecutionPlanTool, handleApproveExecutionPlan);
  server.registerTool(cancelExecutionPlanTool, handleCancelExecutionPlan);

  // ExecutionAdr tools
  server.registerTool(requestExecutionAdrTool, handleRequestExecutionAdr);
  server.registerTool(addExecutionAdrOptionTool, handleAddExecutionAdrOption);
  server.registerTool(approveExecutionAdrTool, handleApproveExecutionAdr);
  server.registerTool(reconcileExecutionAdrTool, handleReconcileExecutionAdr);

  // ExecutionRun tools
  server.registerTool(startExecutionRunTool, handleStartExecutionRun);
  server.registerTool(appendRunEventTool, handleAppendRunEvent);
  server.registerTool(endExecutionRunTool, handleEndExecutionRun);
}
